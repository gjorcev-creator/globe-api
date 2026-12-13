const hmrcApi = "https://api.uktradeinfo.com/OTS";
const northMacedoniaCountryId = 96;
const ukImports = 3;
const ukExports = 4;

async function fetchPartnerTrade(country, year, fetch) {
  if (country !== "United Kingdom" || !year) return null;
  const query = new URL(hmrcApi);
  query.searchParams.set("$filter", `CountryId eq ${northMacedoniaCountryId} and MonthId ge ${year}01 and MonthId le ${year}12 and (FlowTypeId eq ${ukImports} or FlowTypeId eq ${ukExports}) and PortId ge 0 and SuppressionIndex eq 0 and CommodityId gt 0`);
  query.searchParams.set("$select", "Value,FlowTypeId");
  query.searchParams.set("$expand", "Commodity($select=Hs2Code,Hs2Description)");

  try {
    const response = await fetch(query.href, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return null;
    const data = await response.json();
    if (!Array.isArray(data.value) || data["@odata.nextLink"]) return null;
    const totals = { [ukImports]: new Map(), [ukExports]: new Map() };
    for (const { FlowTypeId, Value, Commodity } of data.value) {
      const { Hs2Code, Hs2Description } = Commodity || {};
      if (!Object.hasOwn(totals, FlowTypeId) || !/^\d{2}$/.test(Hs2Code) || Hs2Code === "00" ||
          typeof Hs2Description !== "string" || !Hs2Description.trim() || !Number.isFinite(Value) || Value <= 0) continue;
      const groups = totals[FlowTypeId];
      const value = (groups.get(Hs2Code)?.value || 0) + Value;
      groups.set(Hs2Code, { code: Hs2Code, title: Hs2Description.trim(), value });
    }
    const ranking = (flow, direction) => {
      const products = [...totals[flow].values()].sort((a, b) => b.value - a.value || a.code.localeCompare(b.code))
        .slice(0, 5).map(({ code, title }) => `HS ${code} · ${title}`);
      return products.length ? { year, products, sources: [{
        id: `trade-hmrc-${direction}`, title: `HM Revenue & Customs · UK Overseas Trade Statistics (${year})`,
        source: "api.uktradeinfo.com", url: query.href
      }] } : null;
    };
    const exports = ranking(ukImports, "exports");
    const imports = ranking(ukExports, "imports");
    return exports || imports ? { year, exports, imports } : null;
  } catch (error) {
    console.warn("Partner trade API unavailable:", error.message);
    return null;
  }
}

module.exports = { fetchPartnerTrade };
