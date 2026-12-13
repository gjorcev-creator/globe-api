const countryCodes = require("./trade-partners.json");

const macedonianSources = ["stat.gov.mk", "mfa.gov.mk", "vlada.mk"];
const eurostatSource = {
  title: "Eurostat · Population on 1 January by country of birth",
  url: "https://ec.europa.eu/eurostat/databrowser/view/migr_pop3ctb/default/table?lang=en",
  source: "ec.europa.eu"
};
const worldBankSource = {
  title: "World Bank · International migrant stock, total",
  url: "https://data.worldbank.org/indicator/SM.POP.TOTL",
  source: "data.worldbank.org"
};
const officialCensus = {
  Greece: {
    counterpart: "Greece", year: 2021, count: 1142, tier: "host",
    measure: "Residents of Greece recorded as citizens of North Macedonia in the 2021 census",
    sources: [{
      id: "diaspora-elstat", title: "ELSTAT · 2021 Population Census, Table A02 · Resident population by sex and citizenship",
      url: "https://www.statistics.gr/documents/20181/17286366/A1602_SAM03_TB_DC_00_2011_A02_F_BI.xlsx/fe0784cf-e357-639d-0e51-1f02e51c361e",
      source: "statistics.gr"
    }]
  }
};
const macedonianMigrationProfile = {
  France: {
    counterpart: "France", year: 2020, count: 5330, tier: "macedonian",
    measure: "Citizens of North Macedonia recorded in France in the migration profile’s Eurostat-based series",
    sources: [{
      id: "diaspora-mk-france", title: "Migration in North Macedonia: A Country Profile 2021 · Table 26",
      url: "https://www.stat.gov.mk/publikacii/2023/MP_profil_2021_en.pdf#page=58",
      source: "stat.gov.mk"
    }]
  }
};

function isMacedonianDiasporaSource(source) {
  const { hostname } = new URL(source.url);
  return macedonianSources.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
}

function selectDiaspora(records) {
  const byPriority = ["host", "macedonian", "international"];
  const tier = byPriority.find((priority) => records.some((record) => record.tier === priority));
  const distinct = new Map();
  for (const record of records.filter((entry) => entry.tier === tier).sort((a, b) => b.year - a.year)) {
    const key = `${record.year}:${record.count}`;
    if (!distinct.has(key)) distinct.set(key, record);
  }
  return [...distinct.values()].slice(0, 3);
}

async function getEurostatPopulation(country, birth, fetch) {
  const code = countryCodes[country];
  if (!code && country !== "European Union") return null;
  const geo = country === "European Union" ? "EU27_2020" : code === "GR" ? "EL" : code;
  const url = new URL("https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/migr_pop3ctb");
  for (const [key, value] of Object.entries({ lang: "en", freq: "A", unit: "NR", age: "TOTAL", sex: "T", c_birth: birth, geo })) {
    url.searchParams.set(key, value);
  }
  try {
    const response = await fetch(url.href, { signal: AbortSignal.timeout(4500) });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data.id) || data.id.at(-1) !== "time" || data.size?.slice(0, -1).some((size) => size !== 1) ||
        data.dimension?.geo?.category?.index?.[geo] !== 0 ||
        data.dimension?.c_birth?.category?.index?.[birth] !== 0) return null;
    const years = Object.entries(data.dimension.time?.category?.index || {}).sort(([a], [b]) => Number(b) - Number(a));
    const latest = years.find(([year, index]) => /^\d{4}$/.test(year) && Number.isSafeInteger(data.value?.[index]) && data.value[index] >= 0);
    if (!latest) return null;
    const [year, index] = latest;
    return {
      counterpart: country, year: Number(year), count: data.value[index], tier: "international",
      measure: birth === "MK" ? `Residents of ${country} born in North Macedonia on 1 January`
        : `Foreign-born residents of ${country} from all countries on 1 January`,
      sources: [{ ...eurostatSource, id: `diaspora-eurostat-${birth.toLowerCase()}`, url: url.href }]
    };
  } catch {
    return null;
  }
}

async function getWorldBankContext(country, fetch) {
  const code = country === "European Union" ? "EUU" : countryCodes[country];
  if (!code) return null;
  try {
    const indicator = "SM.POP.TOTL";
    const response = await fetch(`https://api.worldbank.org/v2/country/${code}/indicator/${indicator}?format=json&mrnev=1`,
      { signal: AbortSignal.timeout(4500) });
    if (!response.ok) return null;
    const [, rows] = await response.json();
    const row = rows?.find((entry) => entry.indicator?.id === indicator && /^\d{4}$/.test(entry.date) &&
      Number.isSafeInteger(entry.value) && entry.value >= 0);
    if (!row) return null;
    return {
      counterpart: country, year: Number(row.date), count: row.value, tier: "international",
      measure: `International migrant stock in ${country} from all origins`,
      sources: [{ ...worldBankSource, id: "diaspora-worldbank-total", url: `${worldBankSource.url}?locations=${code}` }]
    };
  } catch {
    return null;
  }
}

async function getPublishedDiaspora(country, fetch) {
  const census = officialCensus[country];
  if (census) return { records: [census], context: null };
  const migrationProfile = macedonianMigrationProfile[country];
  if (migrationProfile) return { records: [migrationProfile], context: null };
  if (country === "Macedonia") return { records: [], context: null };

  const exact = await getEurostatPopulation(country, "MK", fetch);
  if (exact) return { records: [exact], context: null };

  const combined = await Promise.all([getEurostatPopulation(country, "FOR", fetch), getWorldBankContext(country, fetch)]);
  return { records: [], context: { figures: combined.filter(Boolean), sources: [eurostatSource, worldBankSource] } };
}

module.exports = { getPublishedDiaspora, isMacedonianDiasporaSource, macedonianSources, selectDiaspora };
