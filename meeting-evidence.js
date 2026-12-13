const maxDocumentBytes = 700000;
const locales = ["en", "mk", "fr", "de", "es", "it", "el", "bg", "sr", "sq", "pt", "nl", "pl", "sv", "is", "tr"];

function normalizeText(value) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function dateForms(date) {
  const [year, month, day] = date.split("-");
  const numbers = [date, `${day} ${month} ${year}`, `${Number(day)} ${Number(month)} ${year}`];
  const when = new Date(`${date}T12:00:00Z`);
  const localized = locales.flatMap((locale) => ["long", "short"].flatMap((width) => {
    const monthName = new Intl.DateTimeFormat(locale, { day: "numeric", month: width, timeZone: "UTC" })
      .formatToParts(when).find((part) => part.type === "month")?.value;
    return monthName ? [`${Number(day)} ${monthName} ${year}`, `${monthName} ${Number(day)} ${year}`] : [];
  }));
  return [...new Set([...numbers, ...localized].map(normalizeText))];
}

async function pageText(source, fetch) {
  try {
    const response = await fetch(source.url, { redirect: "error", signal: AbortSignal.timeout(3000) });
    if (!response.ok || !/^text\/html\b/i.test(response.headers.get("content-type") || "")) return "";
    const chunks = [];
    let total = 0;
    for await (const chunk of response.body) {
      total += chunk.length;
      if (total > maxDocumentBytes) return "";
      chunks.push(chunk);
    }
    const body = Buffer.concat(chunks).toString("utf8");
    const html = body.match(/<main\b[^>]*>([\s\S]*?)<\/main\s*>/i)?.[1] || body;
    return normalizeText(html.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
      .replace(/<[^>]*>/g, " ").replace(/&(?:nbsp|amp|quot|apos|rsquo|lsquo|rdquo|ldquo|#\d+|#x[a-f\d]+);/gi, " "));
  } catch {
    return "";
  }
}

async function verifyMeetingEvidence(meetings, fetch) {
  const documents = new Map();
  const confirmed = await Promise.all(meetings.map(async ({ evidenceQuote, mkLeaderName, counterpartLeaderName, ...meeting }) => {
    if (![evidenceQuote, mkLeaderName, counterpartLeaderName].every((value) => typeof value === "string")) return null;
    const quote = normalizeText(evidenceQuote);
    const names = [mkLeaderName, counterpartLeaderName].map(normalizeText);
    if (quote.length < 25 || !names.every((name) => name.split(" ").length >= 2)) return null;
    const dates = dateForms(meeting.date);
    const checks = await Promise.all(meeting.sources.map(async (source) => {
      if (!documents.has(source.url)) documents.set(source.url, pageText(source, fetch));
      const text = ` ${await documents.get(source.url)} `;
      return text.includes(` ${quote} `) && names.every((name) => text.includes(` ${name} `)) &&
        dates.some((date) => text.includes(` ${date} `)) ? source : null;
    }));
    const sources = checks.filter(Boolean);
    return sources.length ? { ...meeting, sources } : null;
  }));
  return confirmed.filter(Boolean);
}

module.exports = { normalizeText, pageText, verifyMeetingEvidence };
