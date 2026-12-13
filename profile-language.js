const displayFields = new Set([
  "general", "eu", "usa", "mk", "mediaAnalysis", "confidenceNote", "reminder", "talkingPoints",
  "title", "relevance", "summary", "significance", "caveat", "participants", "discussion", "products",
  "measure", "text", "rationale", "mkInstitution", "counterpartInstitution"
]);
const placeholder = /^No .+ (?:available|data)\.?$|^Reserved for manual input\.?$|^Cross-check confidence unavailable\.?$/i;
const translations = new Map();

function collectDisplayFields(data, language, fields = []) {
  for (const [key, value] of Object.entries(data)) {
    if (key === "products" && Array.isArray(value) && language === "mk") {
      value.forEach((product, index) => {
        if (typeof product === "string" && product.trim()) fields.push([value, index, product]);
      });
    } else if (value && typeof value === "object") {
      collectDisplayFields(value, language, fields);
    } else if (displayFields.has(key) && typeof value === "string" && value.trim() &&
        !placeholder.test(value) && (language === "mk" || key === "title" ||
          ["reminder", "talkingPoints"].includes(key) || /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(value))) {
      fields.push([data, key, value]);
    }
  }
  return fields;
}

async function translateProfile(profile, language, request) {
  const localized = structuredClone(profile);
  const fields = collectDisplayFields(localized, language);
  if (!fields.length) return { ...localized, language, translationStatus: "ready" };
  if (!request) return { ...localized, language, translationStatus: "unavailable" };

  const uniqueTexts = [...new Set(fields.map(([, , value]) => value))];
  const groups = [];
  let group = [];
  let length = 0;
  for (const phrase of uniqueTexts) {
    if (group.length && (group.length >= 24 || length + phrase.length > 7000)) {
      groups.push(group);
      group = [];
      length = 0;
    }
    group.push(phrase);
    length += phrase.length;
  }
  if (group.length) groups.push(group);

  const results = await Promise.allSettled(groups.map(async (texts) => {
    const response = await request(texts, language);
    if (!Array.isArray(response) || response.length !== texts.length ||
        !response.every((value) => typeof value === "string" && value.trim())) throw new Error("Invalid profile translation");
    return response.map((value, index) => [texts[index], value.trim()]);
  }));
  const translated = new Map(results.flatMap((result) => result.status === "fulfilled" ? result.value : []));
  for (const [object, key, original] of fields) {
    if (translated.has(original)) object[key] = translated.get(original);
  }
  return { ...localized, language, translationStatus: translated.size === uniqueTexts.length ? "ready" : "unavailable" };
}

async function localizeProfile(profile, language, request) {
  if (language !== "mk" && language !== "en") return profile;
  const key = `${profile.country}-${language}`;
  const revision = JSON.stringify([profile.updatedAt, profile.reminder, profile.talkingPoints]);
  let cached = translations.get(key);
  if (cached?.revision !== revision || cached?.expiresAt <= Date.now()) {
    const entry = { revision, expiresAt: Infinity };
    entry.promise = translateProfile(profile, language, request).then((result) => {
      entry.expiresAt = Date.now() + (result.translationStatus === "ready" ? 24 * 60 : 1) * 60000;
      return result;
    });
    translations.set(key, entry);
    cached = entry;
  }
  const result = await cached.promise;
  return { ...result, refreshPending: profile.refreshPending };
}

module.exports = { localizeProfile };
