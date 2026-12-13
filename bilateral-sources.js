const mkGovernment = ["mfa.gov.mk", "vlada.mk", "president.mk", "sobranie.mk"];
const euInstitutions = ["europa.eu"];
const commonGovernment = new Set(["europa.eu", "eeas.europa.eu", "state.gov", "whitehouse.gov", "defense.gov", "nato.int", "un.org"]);

const partnerStatistics = {
  Albania: ["instat.gov.al"],
  Argentina: ["indec.gob.ar"],
  Australia: ["abs.gov.au"],
  Austria: ["statistik.at"],
  Belgium: ["statbel.fgov.be", "nbb.be"],
  "Bosnia and Herzegovina": ["bhas.gov.ba"],
  Brazil: ["ibge.gov.br", "comexstat.mdic.gov.br"],
  Bulgaria: ["nsi.bg"],
  Canada: ["statcan.gc.ca", "statcan.canada.ca"],
  Chile: ["ine.gob.cl", "aduana.cl"],
  China: ["stats.gov.cn", "customs.gov.cn"],
  Colombia: ["dane.gov.co"],
  Croatia: ["dzs.hr"],
  Cyprus: ["cystat.gov.cy"],
  "Czech Republic": ["czso.cz", "csu.gov.cz"],
  Denmark: ["dst.dk", "statbank.dk"],
  Estonia: ["stat.ee"],
  "European Union": ["ec.europa.eu"],
  Finland: ["stat.fi", "tulli.fi"],
  France: ["insee.fr", "douane.gouv.fr", "lekiosque.finances.gouv.fr"],
  Germany: ["destatis.de"],
  Greece: ["statistics.gr"],
  Hungary: ["ksh.hu"],
  Iceland: ["statice.is", "hagstofa.is"],
  India: ["mospi.gov.in", "commerce.gov.in", "dgciskol.gov.in"],
  Indonesia: ["bps.go.id"],
  Ireland: ["cso.ie"],
  Israel: ["cbs.gov.il"],
  Italy: ["istat.it"],
  Japan: ["stat.go.jp", "customs.go.jp"],
  Kosovo: ["rks-gov.net"],
  Latvia: ["stat.gov.lv", "csb.gov.lv"],
  Lithuania: ["stat.gov.lt", "osp.stat.gov.lt"],
  Luxembourg: ["statistiques.public.lu"],
  Malta: ["nso.gov.mt"],
  Mexico: ["inegi.org.mx", "economia.gob.mx"],
  Montenegro: ["monstat.org"],
  Netherlands: ["cbs.nl"],
  "New Zealand": ["stats.govt.nz"],
  Norway: ["ssb.no"],
  Poland: ["stat.gov.pl"],
  Portugal: ["ine.pt"],
  Romania: ["insse.ro"],
  Russia: ["rosstat.gov.ru", "customs.gov.ru"],
  Serbia: ["stat.gov.rs"],
  Slovakia: ["statistics.sk"],
  Slovenia: ["stat.si"],
  "South Africa": ["statssa.gov.za", "sars.gov.za"],
  "South Korea": ["kostat.go.kr", "customs.go.kr"],
  Spain: ["ine.es", "comercio.gob.es", "agenciatributaria.es"],
  Sweden: ["scb.se"],
  Switzerland: ["bfs.admin.ch", "bazg.admin.ch", "swiss-impex.admin.ch"],
  Turkey: ["tuik.gov.tr"],
  Ukraine: ["ukrstat.gov.ua"],
  "United Kingdom": ["ons.gov.uk", "uktradeinfo.com"],
  "United States": ["census.gov", "usitc.gov"]
};

const partnerGovernment = {
  Albania: ["kryeministria.al", "punetejashtme.gov.al"],
  Austria: ["bmeia.gv.at", "bundeskanzleramt.gv.at"],
  Canada: ["international.gc.ca", "pm.gc.ca"],
  Croatia: ["gov.hr"],
  Germany: ["auswaertiges-amt.de", "bundesregierung.de"],
  Hungary: ["kormany.hu"],
  Iceland: ["government.is"],
  Italy: ["esteri.it", "governo.it"],
  Kosovo: ["rks-gov.net"],
  Netherlands: ["government.nl"],
  Serbia: ["srbija.gov.rs", "mfa.gov.rs"],
  Slovenia: ["gov.si"],
  Switzerland: ["admin.ch"],
  Turkey: ["mfa.gov.tr", "tccb.gov.tr"],
  "United States": ["state.gov", "whitehouse.gov"]
};

function governmentDomains(country, configured) {
  if (country === "European Union") return [...mkGovernment, ...euInstitutions];
  return [...new Set([...mkGovernment, ...(partnerGovernment[country] || []),
    ...configured.filter((domain) => !commonGovernment.has(domain))])];
}

function statisticsDomains(country) {
  return Object.hasOwn(partnerStatistics, country) ? partnerStatistics[country] : [];
}

function matchesDomain(url, domains) {
  const host = new URL(url).hostname;
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function isPartnerStatistics(source, country) {
  if (!matchesDomain(source.url, statisticsDomains(country))) return false;
  const { hostname, pathname } = new URL(source.url);
  if (country === "European Union") return hostname === "ec.europa.eu" && /^\/eurostat(?:\/|$)/i.test(pathname);
  if (country === "Kosovo") return hostname === "ask.rks-gov.net";
  return true;
}

module.exports = { governmentDomains, statisticsDomains, isPartnerStatistics, matchesDomain };
