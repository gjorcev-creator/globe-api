const partnerCodes = require("./trade-partners.json");

const origin = "https://wits.worldbank.org";
const aggregateGroups = new Set(["All Products", "Capital goods", "Consumer goods", "Intermediate goods", "Raw materials"]);

function tradePath(partner, year) {
  return `/CountryProfile/en/Country/MKD/Year/${year}/TradeFlow/EXPIMP/Partner/${partner}/Product/All-Groups`;
}

function parseTradePage(html, partner) {
  const year = Number(html.match(/<title>\s*North Macedonia Product Exports and Imports to [^<]+? (\d{4}) \| WITS Data\s*<\/title>/i)?.[1]);
  if (!Number.isInteger(year) || year < 1991 || year > new Date().getUTCFullYear()) return null;

  const columns = [0, 1, 2].map((index) => {
    const match = html.match(new RegExp(`var col${index} =\\s*(\\[[^\\r\\n]*?\\]);`));
    return match ? JSON.parse(match[1]) : [];
  });
  const [groups, exports, imports] = columns;
  if (groups[0] !== "All Products" || !exports.length || columns.some((column) => column.length !== groups.length) ||
      !html.includes("text:'Export (US$ Thousand)', datafield:'col1'") ||
      !html.includes("text:'Import (US$ Thousand)', datafield:'col2'")) return null;

  const source = {
    id: "trade-wits",
    title: `World Bank WITS · North Macedonia merchandise trade by product group (${year})`,
    source: "wits.worldbank.org",
    url: origin + tradePath(partner, year)
  };
  const leadingGroups = (values) => groups.map((group, index) => ({ group, value: Number(values[index]) }))
    .filter(({ group, value }) => typeof group === "string" && !aggregateGroups.has(group) && Number.isFinite(value) && value > 0)
    .sort((a, b) => b.value - a.value).slice(0, 5);
  const direction = (values) => {
    const leaders = leadingGroups(values);
    return leaders.length ? { products: leaders.map(({ group }) => group), sources: [source] } : null;
  };
  const trade = { year, exports: direction(exports), imports: direction(imports) };
  if (!trade.exports && !trade.imports) return null;

  const describe = (direction) => direction?.products.join(", ") || "no data";
  return {
    source,
    trade,
    summary: `World Bank WITS merchandise trade (${year}), from North Macedonia’s perspective. Leading export product groups by value: ${describe(trade.exports)}. Leading import product groups by value: ${describe(trade.imports)}. [${source.id}]`
  };
}

async function fetchPublishedTrade(country, fetch) {
  if (!Object.hasOwn(partnerCodes, country)) return null;
  const partner = partnerCodes[country];
  try {
    const response = await fetch(origin + tradePath(partner, "LTST"), { signal: AbortSignal.timeout(5000) });
    if (!response.ok) return null;
    return parseTradePage(await response.text(), partner);
  } catch (error) {
    console.warn("Published trade currently unavailable:", error.message);
    return null;
  }
}

module.exports = { fetchPublishedTrade };
