const day = 86400000;
const cacheMs = 300000;
const internationalDomains = [
  "bbc.com", "bbc.co.uk", "theguardian.com", "france24.com", "reuters.com",
  "apnews.com", "aljazeera.com", "politico.eu", "ft.com", "dw.com", "euronews.com"
];

const localFeeds = {
  Macedonia: [
    ["Meta.mk", "https://www.meta.mk/en/feed/", "meta.mk", true],
    ["Republika", "https://english.republika.mk/feed/", "republika.mk", true]
  ],
  "European Union": [
    ["Euractiv", "https://www.euractiv.com/feed/", "euractiv.com"],
    ["EUobserver", "https://euobserver.com/rss", "euobserver.com"]
  ],
  Fiji: [["FBC News", "https://www.fbcnews.com.fj/feed/", "fbcnews.com.fj", true]],
  France: [
    ["France 24", "https://www.france24.com/en/france/rss", "france24.com", true],
    ["The Local France", "https://www.thelocal.fr/feeds/rss.php", "thelocal.fr", true]
  ],
  Germany: [
    ["DW", "https://rss.dw.com/rdf/rss-en-ger", "dw.com"],
    ["The Local Germany", "https://www.thelocal.de/feeds/rss.php", "thelocal.de", true]
  ],
  "United Kingdom": [["BBC News", "https://feeds.bbci.co.uk/news/uk/rss.xml", "bbc.co.uk", true]],
  "United States": [["NPR", "https://feeds.npr.org/1001/rss.xml", "npr.org"]],
  Australia: [["ABC News", "https://www.abc.net.au/news/feed/51120/rss.xml", "abc.net.au"]],
  India: [["The Hindu", "https://www.thehindu.com/news/national/feeder/default.rss", "thehindu.com", true]],
  Japan: [["The Japan Times", "https://www.japantimes.co.jp/feed/", "japantimes.co.jp"]],
  "New Zealand": [["RNZ", "https://www.rnz.co.nz/rss/national.xml", "rnz.co.nz", true]],
  Nigeria: [["Punch", "https://punchng.com/feed/", "punchng.com"]],
  Pakistan: [["Dawn", "https://www.dawn.com/feeds/home", "dawn.com"]],
  Philippines: [["Rappler", "https://www.rappler.com/feed/", "rappler.com"]],
  Singapore: [["CNA", "https://www.channelnewsasia.com/rssfeeds/8395986", "channelnewsasia.com"]],
  Taiwan: [["Taipei Times", "https://www.taipeitimes.com/xml/index.rss", "taipeitimes.com"]]
};

const localPublishers = {
  Albania: ["tiranatimes.com", "exit.al"], Argentina: ["batimes.com.ar", "buenosairesherald.com"],
  Armenia: ["armenpress.am", "civilnet.am"], Australia: ["sbs.com.au", "smh.com.au"],
  Austria: ["thelocal.at"], Belgium: ["brusselstimes.com"], Bosnia: ["sarajevotimes.com"],
  Brazil: ["agenciabrasil.ebc.com.br", "brazilreports.com"], Bulgaria: ["sofiaglobe.com", "bta.bg"],
  Canada: ["cbc.ca", "ctvnews.ca", "globalnews.ca"], Chile: ["santiagotimes.cl"],
  China: ["scmp.com", "chinadaily.com.cn"], Colombia: ["colombiareports.com", "thecitypaperbogota.com"],
  Croatia: ["total-croatia-news.com"], Cyprus: ["cyprus-mail.com"], "Czech Republic": ["expats.cz", "english.radio.cz"],
  Denmark: ["thelocal.dk", "cphpost.dk"], Egypt: ["english.ahram.org.eg", "dailynewsegypt.com"],
  Estonia: ["news.err.ee"], Ethiopia: ["addisstandard.com"], Finland: ["yle.fi", "helsinkitimes.fi"],
  France: ["lemonde.fr"], Georgia: ["civil.ge", "agenda.ge"], Greece: ["ekathimerini.com", "amna.gr"],
  Hungary: ["telex.hu", "dailynewshungary.com"], Iceland: ["icelandreview.com", "mbl.is"],
  Indonesia: ["thejakartapost.com", "en.antaranews.com"], Iran: ["tehrantimes.com", "iranintl.com"],
  Iraq: ["rudaw.net", "shafaq.com"], Ireland: ["rte.ie", "irishtimes.com", "thejournal.ie"],
  Israel: ["timesofisrael.com", "jpost.com"], Italy: ["ansa.it", "thelocal.it"],
  Japan: ["www3.nhk.or.jp", "mainichi.jp"], Jordan: ["jordantimes.com"], Kenya: ["nation.africa", "standardmedia.co.ke"],
  Kosovo: ["koha.net", "prishtinainsight.com"], Latvia: ["eng.lsm.lv"], Lebanon: ["today.lorientlejour.com"],
  Lithuania: ["lrt.lt", "baltictimes.com"], Luxembourg: ["today.rtl.lu", "luxtimes.lu"],
  Macedonia: ["mia.mk"], Malaysia: ["thestar.com.my", "malaymail.com"], Malta: ["timesofmalta.com"],
  Mexico: ["mexiconewsdaily.com"], Moldova: ["moldpres.md"], Montenegro: ["en.vijesti.me"],
  Morocco: ["moroccoworldnews.com"], Nepal: ["kathmandupost.com"], Netherlands: ["dutchnews.nl", "nltimes.nl"],
  Norway: ["thelocal.no"], Poland: ["notesfrompoland.com", "tvpworld.com"], Portugal: ["theportugalnews.com"],
  Qatar: ["thepeninsulaqatar.com", "gulf-times.com"], Romania: ["romania-insider.com", "agerpres.ro"],
  Russia: ["themoscowtimes.com", "tass.com"], Rwanda: ["newtimes.co.rw"], "Saudi Arabia": ["arabnews.com", "saudigazette.com.sa"],
  Serbia: ["n1info.rs", "b92.net", "balkaninsight.com"], Slovakia: ["spectator.sme.sk"], Slovenia: ["sta.si", "sloveniatimes.com"],
  "South Africa": ["news24.com", "dailymaverick.co.za"], "South Korea": ["koreatimes.co.kr", "koreaherald.com", "en.yna.co.kr"],
  Spain: ["elpais.com", "thelocal.es"], "Sri Lanka": ["dailymirror.lk", "dailynews.lk"],
  Sweden: ["thelocal.se", "sverigesradio.se"], Switzerland: ["swissinfo.ch", "thelocal.ch"],
  Thailand: ["bangkokpost.com", "nationthailand.com"], Turkey: ["hurriyetdailynews.com", "dailysabah.com"],
  Ukraine: ["kyivindependent.com", "ukrinform.net"], "United Arab Emirates": ["thenationalnews.com", "gulfnews.com"],
  "United Kingdom": ["independent.co.uk", "theguardian.com", "bbc.com", "news.sky.com"],
  "United States": ["nbcnews.com", "pbs.org", "cbsnews.com", "apnews.com"],
  Vietnam: ["vietnamnews.vn", "e.vnexpress.net"], "European Union": ["euronews.com", "politico.eu"]
};

const aliases = {
  Macedonia: "North Macedonia|Macedonian|Skopje|Mickoski",
  "European Union": "European Union|EU|European Commission|European Parliament|Eurozone|Brussels|Europe|European",
  "United States": "United States|U.S.|US|American|White House|Washington",
  "United Kingdom": "United Kingdom|UK|British|Britain|Westminster|Downing Street",
  France: "France|French|Paris|Macron", Germany: "Germany|German|Berlin|Bundestag|Merz",
  Greece: "Greece|Greek|Athens", Australia: "Australia|Australian|Canberra",
  Canada: "Canada|Canadian|Ottawa", India: "India|Indian|New Delhi", Japan: "Japan|Japanese|Tokyo",
  Russia: "Russia|Russian|Moscow|Kremlin", Ukraine: "Ukraine|Ukrainian|Kyiv",
  Turkey: "Turkey|Türkiye|Turkish|Ankara", "Czech Republic": "Czech Republic|Czechia|Czech|Prague",
  "South Korea": "South Korea|South Korean|Seoul", "North Korea": "North Korea|North Korean|Pyongyang",
  "United Republic of Tanzania": "Tanzania|Tanzanian|Dodoma", "East Timor": "East Timor|Timor-Leste",
  "Ivory Coast": "Ivory Coast|Côte d’Ivoire", Taiwan: "Taiwan|Taiwanese|Taipei"
};

const priorityTopics = /\b(?:diplomac\w*|bilateral|embassy|ambassador|government|parliament|election\w*|president|minister\w*|politic\w*|coalition|cabinet|economic|economy|budget|trade|tariff\w*|investment|inflation|bank\w*|energy|security|defen[cs]e|military|army|sanction\w*|ceasefire|war|conflict|nato|agreement|summit|foreign|congress|vote|policy|legislat\w*|protest\w*)\b/i;

function normalizedLink(link) {
  try {
    const url = new URL(link);
    if (url.protocol !== "https:" || url.username || url.password || url.port ||
        !/^[a-z\d-]+(?:\.[a-z\d-]+)*\.[a-z]{2,}$/i.test(url.hostname)) return "";
    url.hostname = url.hostname.replace(/^www\./, "");
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (/^(?:utm_.+|fbclid|gclid|cmpid|at_medium|at_campaign)$/i.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    url.pathname = url.pathname.replace(/\/$/, "") || "/";
    return url.href;
  } catch {
    return "";
  }
}

const headlineKey = (title) => title.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const isRecent = (date, now) => Number.isFinite(date) && date <= now && now - date <= 7 * day;
const hasDomain = (url, domains) => domains.some((domain) => {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return host === domain || host.endsWith(`.${domain}`);
});
const localDomains = (country) => [...new Set([
  ...(localFeeds[country] || []).map(([, , domain]) => domain), ...(localPublishers[country] || [])
])];

function countryMatches(country, text) {
  return (aliases[country] || country).split("|").some((name) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[^\\p{L}])${escaped}(?=$|[^\\p{L}])`, /^[A-Z]{2,3}$/.test(name) ? "u" : "iu").test(text);
  });
}

function selectNews(entries, now = Date.now()) {
  const urls = new Set();
  const titles = new Set();
  const output = [];
  for (const scope of ["local", "international"]) {
    let count = 0;
    const sorted = entries.filter((entry) => entry.scope === scope && isRecent(entry.date, now))
      .sort((a, b) => Number(now - a.date > day) - Number(now - b.date > day) ||
        Number(b.priority) - Number(a.priority) || b.date - a.date);
    for (const entry of sorted) {
      const url = normalizedLink(entry.url);
      const title = headlineKey(entry.title);
      if (!url || !title || urls.has(url) || titles.has(title)) continue;
      urls.add(url);
      titles.add(title);
      output.push({ title: entry.title, source: entry.source, link: entry.url,
        publishedAt: entry.publishedAt || new Date(entry.date).toISOString(), scope });
      if (++count === 3) break;
    }
  }
  return output;
}

function parseSearchArticles(parts, country, missing, now = Date.now()) {
  let rows;
  try {
    const text = parts.map((part) => part.text).join("");
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end < start) return [];
    rows = JSON.parse(text.slice(start, end + 1)).articles;
  } catch {
    return [];
  }
  if (!Array.isArray(rows)) return [];
  const citations = new Set(parts.flatMap(({ annotations }) => (annotations || [])
    .filter(({ type }) => type === "url_citation").map(({ url }) => normalizedLink(url)).filter(Boolean)));
  const local = localDomains(country);
  return rows.flatMap((row) => {
    if (!row || typeof row.title !== "string" || !row.title.trim() || row.title.length > 400 ||
        typeof row.source !== "string" || !row.source.trim() || row.source.length > 100 ||
        typeof row.url !== "string" || row.language !== "en" || typeof row.publishedAt !== "string" ||
        !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(row.publishedAt)) return [];
    const canonical = normalizedLink(row.url);
    const date = Date.parse(row.publishedAt);
    const dayStart = Date.parse(`${row.publishedAt.slice(0, 10)}T00:00:00Z`);
    const { scope } = row;
    if (!missing.includes(scope) || !canonical || !citations.has(canonical) || !isRecent(date, now) ||
        !Number.isFinite(dayStart) || new Date(dayStart).toISOString().slice(0, 10) !== row.publishedAt.slice(0, 10) ||
        !new URL(canonical).pathname.replaceAll("/", "")) return [];
    const international = hasDomain(canonical, internationalDomains);
    if (scope === "local" && !(hasDomain(canonical, local) ||
        (!local.length && !international && row.publisherCountry === country))) return [];
    if (scope === "international" && (!international || hasDomain(canonical, local))) return [];
    return [{ ...row, date, priority: ["diplomacy", "politics", "economy", "security"].includes(row.topic) }];
  });
}

function createCountryNews({ readFeed, readInternational, search, translate }) {
  const newsCache = new Map();
  const feedCache = new Map();

  function fromLocalFeed([name, url, domain, domestic]) {
    const saved = feedCache.get(url);
    if (saved && saved.expires > Date.now()) return saved.promise;
    const feed = { name, url, domains: [domain, ...(domain === "bbc.co.uk" ? ["bbc.com"] : [])] };
    const promise = readFeed(feed).then((entries) => entries.map((entry) => ({ ...entry, domestic, scope: "local" })));
    feedCache.set(url, { expires: Date.now() + cacheMs, promise });
    return promise;
  }

  function start(country) {
    let entry = newsCache.get(country);
    if (entry?.expires > Date.now()) return entry;
    entry = { expires: Date.now() + cacheMs, titles: [], translations: new Map() };
    newsCache.set(country, entry);
    entry.promise = (async () => {
      const domains = localDomains(country);
      const [world, local] = await Promise.all([readInternational(), Promise.all((localFeeds[country] || []).map(fromLocalFeed))]);
      const now = Date.now();
      const ranked = [...world.filter((article) => countryMatches(country, article.title))
        .map((article) => ({ ...article, scope: hasDomain(article.url, domains) ? "local" : "international" })),
        ...local.flat().filter((article) => article.domestic || countryMatches(country, `${article.title} ${article.description}`))]
        .map((article) => ({ ...article, priority: priorityTopics.test(`${article.title} ${article.description}`) }));
      entry.titles = selectNews(ranked, now);
      const missing = ["international", "local"].filter((scope) => entry.titles.filter((row) => row.scope === scope).length < 3);
      if (search && missing.length) {
        try {
          const parts = await search(country, missing, domains, internationalDomains, now);
          entry.titles = selectNews([...ranked, ...parseSearchArticles(parts, country, missing, Date.now())]);
        } catch {
          // Keep the validated RSS results when the search provider is unavailable.
        }
      }
      return entry.titles;
    })();
    return entry;
  }

  async function read(country, language) {
    const entry = start(country);
    const news = await entry.promise;
    const recent = news.filter(({ publishedAt }) => isRecent(Date.parse(publishedAt), Date.now()));
    if (language !== "mk" || !recent.length || !translate) {
      return { news: recent, ...(language === "mk" && recent.length ? { newsTranslationStatus: "unavailable" } : {}) };
    }
    if (!entry.translations.has(language)) {
      entry.translations.set(language, (async () => {
        try {
          const titles = await translate(news.map(({ title }) => title), language);
          if (!Array.isArray(titles) || titles.length !== news.length || !titles.every((title) => typeof title === "string" && title.trim())) throw new Error("Translation unavailable");
          return news.map((row, index) => ({ ...row, originalTitle: row.title, title: titles[index].trim() }));
        } catch {
          return null;
        }
      })());
    }
    const localized = await entry.translations.get(language);
    return localized ? { news: localized.filter(({ publishedAt }) => isRecent(Date.parse(publishedAt), Date.now())) }
      : { news: recent, newsTranslationStatus: "unavailable" };
  }

  return { read };
}

module.exports = { createCountryNews, selectNews, parseSearchArticles, normalizedLink };
