const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createCountryNews, normalizedLink, parseSearchArticles, selectNews } = require("../country-news");

const hour = 3600000;
const article = (title, host, path, date, scope, priority = true) => ({
  title, source: host, url: `https://${host}/${path}`, date, scope, priority, description: ""
});

test("caps both buckets, prefers recent topical items, and removes duplicated headlines and URLs", () => {
  const now = Date.now();
  const local = article("Parliament approves trade agreement", "meta.mk", "en/trade", now - hour, "local");
  const sameLink = { ...local, title: "Another title", url: local.url + "?utm_source=rss", scope: "international" };
  const sameTitle = article("Parliament approves trade agreement!", "bbc.com", "other", now - hour, "international");
  const stale = article("Stale news", "bbc.com", "old", now - 169 * hour, "international");
  const future = article("Future news", "bbc.com", "next", now + hour, "international");
  const staleTopic = article("Diplomatic summit", "bbc.com", "summit", now - 30 * hour, "international");
  const newerTopic = article("Election vote", "bbc.com", "vote", now - 2 * hour, "international");
  const newestGeneral = article("General feature", "bbc.com", "feature", now - hour, "international", false);
  const extra = article("Fourth international", "bbc.com", "four", now - 100 * hour, "international");
  const result = selectNews([local, sameLink, sameTitle, stale, future, staleTopic, newerTopic, newestGeneral, extra], now);
  assert.deepEqual(result.map(({ title }) => title), [local.title, newerTopic.title, newestGeneral.title, staleTopic.title]);
  assert.equal(result[0].link, local.url);
  assert.equal(result[0].publishedAt, new Date(local.date).toISOString());
  assert.equal(normalizedLink("https://www.bbc.co.uk/news?utm_campaign=feed"), "https://bbc.co.uk/news");
});

test("only accepts cited, original, recent English fallback entries with the relevant publisher scope", () => {
  const now = Date.parse("2026-06-12T18:00:00Z");
  const base = { title: "Election coverage", source: "Local News", publishedAt: "2026-06-12",
    language: "en", scope: "local", publisherCountry: "Macedonia", topic: "politics" };
  const rows = [
    { ...base, url: "https://meta.mk/en/verified?utm_source=web" },
    { ...base, url: "https://meta.mk/en/uncited" },
    { ...base, url: "https://meta.mk/en/foreign", language: "mk" },
    { ...base, url: "https://meta.mk/en/old", publishedAt: "2026-06-03" },
    { ...base, url: "https://bbc.com/news/national" },
    { ...base, url: "https://reuters.com/world/national", scope: "international" },
    { ...base, url: "https://meta.mk/en/wrong", publishedAt: "2026-06-32" },
    { ...base, url: "https://127.0.0.1/news" }
  ];
  const parts = [{
    text: JSON.stringify({ articles: rows }),
    annotations: rows.filter(({ url }) => !url.includes("uncited")).map(({ url }) =>
      ({ type: "url_citation", url: url.replace("?utm_source=web", "") }))
  }];
  const result = parseSearchArticles(parts, "Macedonia", ["international", "local"], now);
  assert.deepEqual(result.map(({ url }) => url), [rows[0].url, rows[5].url]);
  assert.equal(selectNews(result, now)[0].publishedAt, "2026-06-12");
});

test("coalesces concurrent country and translation requests for five minutes, then refreshes", async (t) => {
  const initial = Date.now();
  const clock = t.mock.method(Date, "now", () => initial);
  const calls = { feeds: 0, world: 0, search: 0, translate: 0 };
  const engine = createCountryNews({
    readFeed: async () => { calls.feeds++; return [article("Skopje trade minister", "meta.mk", "en/trade", initial - hour)]; },
    readInternational: async () => { calls.world++; return [article("Macedonian diplomacy", "reuters.com", "world/mk", initial - hour)]; },
    search: async () => { calls.search++; return []; },
    translate: async (titles) => { calls.translate++; return titles.map(() => "Преведен наслов"); }
  });
  const [mk, en, repeated] = await Promise.all([engine.read("Macedonia", "mk"), engine.read("Macedonia", "en"), engine.read("Macedonia", "mk")]);
  assert.deepEqual(mk, repeated);
  assert.equal(en.news.length, 2);
  assert.equal(mk.news[0].originalTitle, en.news[0].title);
  assert.equal(mk.news[0].publishedAt, en.news[0].publishedAt);
  assert.equal(mk.news[0].link, en.news[0].link);
  assert.deepEqual(calls, { feeds: 2, world: 1, search: 1, translate: 1 });
  clock.mock.mockImplementation(() => initial + 300001);
  await engine.read("Macedonia", "mk");
  assert.deepEqual(calls, { feeds: 4, world: 2, search: 2, translate: 2 });
});

test("supports the EU and a country without a configured local feed and tolerates provider errors", async () => {
  const now = Date.now();
  let fallbackCountry;
  const engine = createCountryNews({
    readFeed: async () => [article("European Commission defence proposal", "euractiv.com", "policy/eu", now - hour)],
    readInternational: async () => [article("EU trade talks", "bbc.com", "news/eu", now - hour)],
    search: async (country, missing) => {
      fallbackCountry = country;
      if (country === "European Union") throw new Error("provider offline");
      assert.deepEqual(missing, ["international", "local"]);
      const url = "https://example.com/vanuatu-election";
      return [{ annotations: [{ type: "url_citation", url }], text: JSON.stringify({ articles: [{
        url, title: "Vanuatu election debate", source: "Publisher", scope: "local", language: "en",
        topic: "politics", publisherCountry: "Vanuatu", publishedAt: new Date(now - hour).toISOString()
      }] }) }];
    },
    translate: async () => { throw new Error("provider offline"); }
  });
  const eu = await engine.read("European Union", "mk");
  assert.deepEqual(eu.news.map(({ scope }) => scope), ["local", "international"]);
  assert.equal(eu.newsTranslationStatus, "unavailable");
  const vanuatu = await engine.read("Vanuatu", "en");
  assert.equal(fallbackCountry, "Vanuatu");
  assert.equal(vanuatu.news.length, 1);
  assert.equal(vanuatu.news[0].scope, "local");
});
