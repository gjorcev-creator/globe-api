const partnerCodes = require("./trade-partners.json");

const makStat = "https://makstat.stat.gov.mk/PXWeb";
const tradeFolder = "MakStat/NadvoresnaTrgovija/DetalniPod/DetKumHS/ZemjiHS";
const tradeApi = `${makStat}/api/v1/en/${tradeFolder}`;
let catalogue;

async function requestTable(url, fetch, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(5500) });
  if (!response.ok) throw new Error(`MAKStat HTTP ${response.status}`);
  return response.json();
}

async function getAnnualTables(fetch) {
  if (catalogue?.expiresAt > Date.now()) return catalogue.tables;
  const entries = await requestTable(tradeApi, fetch);
  const years = new Map();
  for (const { id, text } of entries) {
    if (!/^\d+_CnZemji_\w+\.px$/.test(id) || !/\b(?:definitive|final) data\b/i.test(text)) continue;
    const year = Number(text.match(/\b01\s*-\s*12\.(\d{4})\b/)?.[1]);
    if (!Number.isInteger(year) || year >= new Date().getUTCFullYear()) continue;
    const tables = years.get(year) || { year };
    if (text.startsWith("Exports by countries")) tables.exports = id;
    if (text.startsWith("Imports by countries")) tables.imports = id;
    years.set(year, tables);
  }
  const tables = [...years.values()].filter((entry) => entry.exports && entry.imports).sort((a, b) => b.year - a.year)[0];
  if (tables) catalogue = { tables, expiresAt: Date.now() + 24 * 60 * 60000 };
  return tables;
}

async function getRanking(fetch, table, partner, year, direction) {
  const dimensions = ["Назив на код", "Земја", direction === "imports" ? "Варијабли" : "Варијабла"];
  const values = [["all", "*"], ["item", partner], ["item", "2"]];
  const query = dimensions.map((code, index) => ({
    code, selection: { filter: values[index][0], values: [values[index][1]] }
  }));
  const data = await requestTable(`${tradeApi}/${table}`, fetch, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, response: { format: "json-stat2" } })
  });
  if (data.class !== "dataset" || data.id?.join("|") !== dimensions.join("|") ||
      data.size?.[1] !== 1 || data.size?.[2] !== 1 ||
      data.dimension?.[dimensions[1]]?.category?.index?.[partner] !== 0 ||
      data.dimension?.[dimensions[2]]?.category?.index?.["2"] !== 0) return null;

  const products = data.dimension?.[dimensions[0]]?.category;
  const ranking = Object.entries(products?.index || {})
    .filter(([code, index]) => /^\d{2}$/.test(code) && code !== "00" && Number.isFinite(data.value?.[index]) && data.value[index] > 0)
    .map(([code, index]) => ({ code, name: products.label?.[code]?.replace(/^\d{2}\s+/, "").trim(), value: data.value[index] }))
    .filter(({ name }) => name)
    .sort((a, b) => b.value - a.value || a.code.localeCompare(b.code))
    .slice(0, 5)
    .map(({ code, name }) => `HS ${code} · ${name}`);
  if (!ranking.length) return null;
  return {
    year, products: ranking,
    sources: [{
      id: `makstat-${direction}`, title: `State Statistical Office · MAKStat · ${direction} by partner and HS code (${year})`,
      source: "makstat.stat.gov.mk", url: `${makStat}/pxweb/en/${tradeFolder}/${table}`
    }]
  };
}

async function fetchPublishedTrade(country, fetch) {
  if (!Object.hasOwn(partnerCodes, country)) return null;
  try {
    const tables = await getAnnualTables(fetch);
    if (!tables) return null;
    const results = await Promise.allSettled(["exports", "imports"].map((direction) =>
      getRanking(fetch, tables[direction], partnerCodes[country], tables.year, direction)));
    const [exports, imports] = results.map((result) => result.status === "fulfilled" ? result.value : null);
    if (!exports && !imports) return null;
    return { year: tables.year, exports, imports };
  } catch (error) {
    console.warn("MAKStat unavailable:", error.message);
    return null;
  }
}

module.exports = { fetchPublishedTrade };
