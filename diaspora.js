const countryCodes = require("./trade-partners.json");
const nationalStatistics = require("./national-statistics-domains.json");
const unMigration = require("./un-migration-stock-2024.json");
const { normalizeText, pageText } = require("./meeting-evidence");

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
const nationalFigures = {
  Australia: {
    counterpart: "Australia", year: 2025, count: 48680, tier: "host", referenceDate: "2025-06-30",
    measure: "Preliminary estimate of Australian residents born in North Macedonia, rounded to the nearest ten",
    sources: [{
      id: "diaspora-abs", title: "Australian Bureau of Statistics · Population by country of birth, table 1.1",
      url: "https://www.abs.gov.au/statistics/people/population/australias-population-country-birth/jun-2025/34090DO001_2025.xlsx",
      source: "abs.gov.au"
    }]
  },
  Germany: {
    counterpart: "Germany", year: 2025, count: 161120, tier: "host", referenceDate: "2025-12-31",
    measure: "People in Germany recorded with North Macedonian citizenship in the Central Register of Foreigners",
    sources: [{
      id: "diaspora-destatis", title: "Destatis · Foreign population 2025 · Central Register of Foreigners, table 12521-03",
      url: "https://www.destatis.de/DE/Themen/Gesellschaft-Umwelt/Bevoelkerung/Migration-Integration/Publikationen/Downloads-Migration/statistischer-bericht-auslaend-bevoelkerung-2010200257005.html",
      source: "destatis.de"
    }]
  },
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
// National report, table 26. Country entries with no published 2020 value are omitted.
const migrationProfileCounts = {
  Austria: 24088, Belgium: 5061, Bulgaria: 2936, "Czech Republic": 2316, Denmark: 3763,
  Estonia: 20, Finland: 235, France: 5330, Germany: 111786, Hungary: 322, Iceland: 54,
  Ireland: 74, Italy: 55816, Latvia: 10, Liechtenstein: 142, Lithuania: 8, Luxembourg: 398, Norway: 1102,
  Portugal: 66, Romania: 220, Slovakia: 480, Slovenia: 13324, Sweden: 2938,
  Switzerland: 67108, Turkey: 1861
};
const eurostatBase = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data";
const eurostatSeries = new Map();

function diasporaStatisticsDomains(country) {
  if (country === "European Union") return ["ec.europa.eu"];
  // The base directory is the UN Statistics Division's National Statistical Offices list.
  // https://unstats.un.org/home/nso_sites/
  return Object.hasOwn(nationalStatistics, country) ? nationalStatistics[country] : [];
}

function hasCurrentNationalFigure(country) {
  return nationalFigures[country]?.year >= new Date().getUTCFullYear() - 1;
}

function isHostDiasporaSource(source, country) {
  const { hostname, pathname } = new URL(source.url);
  if (country === "European Union") return hostname === "ec.europa.eu" && /^\/eurostat(?:\/|$)/i.test(pathname);
  return diasporaStatisticsDomains(country).some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
}

function migrationProfileRecord(country) {
  if (!Object.hasOwn(migrationProfileCounts, country)) return null;
  const page = ["Norway", "Portugal", "Romania", "Slovakia", "Slovenia", "Sweden", "Switzerland", "Turkey"].includes(country) ? 59 : 58;
  return {
    counterpart: country, year: 2020, count: migrationProfileCounts[country], tier: "macedonian",
    measure: `Citizens of North Macedonia recorded in ${country} in the migration profile’s Eurostat-based series`,
    sources: [{
      id: "diaspora-mk-profile", title: "Migration in North Macedonia: A Country Profile 2021 · Table 26",
      url: `https://www.stat.gov.mk/publikacii/2023/MP_profil_2021_en.pdf#page=${page}`,
      source: "stat.gov.mk"
    }]
  };
}

function internationalEstimate(country) {
  const code = Object.hasOwn(countryCodes, country) ? countryCodes[country] : null;
  if (!code || !Object.hasOwn(unMigration.estimates, code)) return null;
  const [count, basis] = unMigration.estimates[code];
  const description = basis === "foreign-born" ? "residents born in North Macedonia" :
    basis === "foreign citizens" ? "residents by North Macedonian citizenship" : "migrants from North Macedonia";
  return {
    counterpart: country, year: 2024, count, tier: "international", referenceDate: unMigration.referenceDate,
    measure: `UN DESA estimate of ${description} in ${country}${basis === "imputed" ? " (imputed from available data)" : ""}`,
    sources: [
      { id: "diaspora-undesa", title: unMigration.title, url: unMigration.officialUrl, source: "un.org" },
      { id: "diaspora-undesa-table", title: "Original UN workbook, Table 1 · archived by DataHub (CC BY 3.0 IGO)",
        url: unMigration.workbook, source: "raw.githubusercontent.com" }
    ]
  };
}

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

async function verifyDiasporaRecords(records, fetch) {
  const documents = new Map();
  const verified = await Promise.all(records.slice(0, 6).map(async ({ evidenceQuote, ...row }) => {
    if (typeof evidenceQuote !== "string") return null;
    const quote = normalizeText(evidenceQuote);
    const grouped = normalizeText(row.count.toLocaleString("en-US"));
    const countPresent = [String(row.count), grouped].some((count) => ` ${quote} `.includes(` ${count} `));
    if (!countPresent || !/macedon|makedon|mazedon|македон|μακεδον/.test(quote)) return null;
    const sources = (await Promise.all(row.sources.map(async (source) => {
      if (!documents.has(source.url)) documents.set(source.url, pageText(source, fetch));
      const document = ` ${await documents.get(source.url)} `;
      if (!document.includes(` ${quote} `) || !document.includes(` ${row.year} `)) return null;
      if (row.tier === "macedonian") {
        const code = countryCodes[row.counterpart];
        const localName = code && new Intl.DisplayNames(["mk"], { type: "region" }).of(code);
        if (![row.counterpart, localName].some((name) => name && ` ${quote} `.includes(` ${normalizeText(name)} `))) return null;
      }
      return source;
    }))).filter(Boolean);
    return sources.length ? { ...row, sources } : null;
  }));
  return verified.filter(Boolean);
}

function eurostatGeo(country) {
  if (country === "European Union") return "EU27_2020";
  const code = Object.hasOwn(countryCodes, country) ? countryCodes[country] : null;
  return code === "GR" ? "EL" : code;
}

async function getEurostatSeries(dataset, dimension, fetch) {
  const current = eurostatSeries.get(dataset);
  if (current?.until > Date.now()) return current.data;
  const url = new URL(`${eurostatBase}/${dataset}`);
  for (const [key, value] of Object.entries({ lang: "en", freq: "A", unit: "NR", age: "TOTAL", sex: "T", [dimension]: "MK" })) {
    url.searchParams.set(key, value);
  }
  const data = (async () => {
    try {
      const response = await fetch(url.href, { signal: AbortSignal.timeout(5200) });
      if (!response.ok) throw new Error("Eurostat series unavailable");
      const payload = await response.json();
      if (!Array.isArray(payload.id) || payload.id.at(-2) !== "geo" || payload.id.at(-1) !== "time" ||
          !Array.isArray(payload.size) || payload.size.slice(0, -2).some((size) => size !== 1) ||
          payload.dimension?.[dimension]?.category?.index?.MK !== 0) throw new Error("Unexpected Eurostat series");
      return { payload, url };
    } catch {
      eurostatSeries.delete(dataset);
      return null;
    }
  })();
  eurostatSeries.set(dataset, { data, until: Date.now() + 12 * 60 * 60000 });
  return data;
}

async function getEurostatBilateral(country, dataset, dimension, fetch) {
  const geo = eurostatGeo(country);
  if (!geo) return null;
  const series = await getEurostatSeries(dataset, dimension, fetch);
  if (!series) return null;
  const { payload, url } = series;
  const index = payload.dimension.geo?.category?.index?.[geo];
  if (!Number.isInteger(index)) return null;
  const years = payload.dimension.time?.category?.index || {};
  const offset = index * payload.size.at(-1);
  const values = Object.entries(years).sort(([a], [b]) => Number(b) - Number(a));
  const latest = values.find(([year, position]) => /^\d{4}$/.test(year) &&
    Number.isSafeInteger(payload.value?.[offset + position]) && payload.value[offset + position] >= 0);
  if (!latest) return null;
  const [year, position] = latest;
  const citation = new URL(url.href);
  citation.searchParams.set("geo", geo);
  citation.searchParams.set("time", year);
  const citizenship = dimension === "citizen";
  return {
    counterpart: country, year: Number(year), count: payload.value[offset + position], tier: "international",
    referenceDate: `${year}-01-01`,
    measure: citizenship ? `Residents of ${country} with North Macedonian citizenship` : `Residents of ${country} born in North Macedonia`,
    sources: [{
      id: `diaspora-eurostat-${dimension}`, title: `Eurostat · Population on 1 January by ${citizenship ? "citizenship" : "country of birth"}`,
      source: "ec.europa.eu", url: citation.href
    }]
  };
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
  const nationalFigure = Object.hasOwn(nationalFigures, country) ? nationalFigures[country] : null;
  if (nationalFigure) return { records: [nationalFigure], context: null };
  const migrationProfile = migrationProfileRecord(country);
  if (migrationProfile) return { records: [migrationProfile], context: null };
  if (country === "Macedonia") return { records: [], context: null };

  const exact = (await Promise.all([
    getEurostatBilateral(country, "migr_pop1ctz", "citizen", fetch),
    getEurostatBilateral(country, "migr_pop3ctb", "c_birth", fetch)
  ])).filter(Boolean);
  if (exact.length) return { records: exact, context: null };

  const unEstimate = internationalEstimate(country);
  if (unEstimate) return { records: [unEstimate], context: null };

  const combined = await Promise.all([getEurostatPopulation(country, "FOR", fetch), getWorldBankContext(country, fetch)]);
  return { records: [], context: { figures: combined.filter(Boolean), sources: [eurostatSource, worldBankSource] } };
}

module.exports = {
  getPublishedDiaspora, diasporaStatisticsDomains, hasCurrentNationalFigure, isHostDiasporaSource, isMacedonianDiasporaSource,
  macedonianSources, selectDiaspora, verifyDiasporaRecords
};
