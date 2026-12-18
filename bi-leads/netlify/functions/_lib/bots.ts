// Is this click probably a security scanner / link preview / crawler rather than a person?
// Corporate mail filters and chat apps open every link in an email within seconds, which would
// otherwise look like lots of "clicks".

const BOT_UA = new RegExp(
  [
    "bot", "crawl", "spider", "slurp", "scan", "preview", "fetch", "headless", "phantom", "pagerenderer",
    "wget", "curl", "python", "java/", "go-http", "libwww", "httpclient", "axios", "okhttp/[0-3]\\.", "node-",
    "facebookexternalhit", "whatsapp", "telegram", "skype", "slack", "discord", "linkedin", "twitter", "pinterest",
    "applebot", "bingpreview", "safelinks", "microsoft office", "ms-office", "barracuda", "proofpoint", "mimecast",
    "symantec", "fireeye", "trend ?micro", "zscaler", "forcepoint", "mcafee", "sophos", "cisco", "ironport",
    "messagelabs", "mailscanner", "virustotal", "urlscan", "google-safety", "googleother", "feedfetcher",
    "ahrefs", "semrush", "mj12", "dotbot", "yandex", "baidu", "duckduck", "petalbot", "bytespider", "gptbot",
    "claudebot", "ccbot", "nessus", "qualys", "rapid7", "wappalyzer", "monitor", "uptime", "pingdom",
  ].join("|"),
  "i",
);

export function isBotUserAgent(ua: string | null | undefined, method = "GET"): boolean {
  if (method === "HEAD") return true; // people's browsers don't send HEAD
  const s = (ua || "").trim();
  if (s.length < 10) return true; // real browsers send a long user agent
  return BOT_UA.test(s);
}
