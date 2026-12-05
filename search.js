var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

var ADPU_PATTERNS = [
  /\badpu\b/i,
  /pedaqoji universitet/i,
  /adpu\.edu\.az/i,
  /adpu-nun|adpu-da|adpu-ya|adpu-dan|adpu-nu/i,
  /azerbaijan state pedagogical university/i,
  /азербайджанский государственный педагогический университет/i
];

// Yerli və xarici RSS / Feed mənbələri
var RSS_SOURCES = [
  { name: "ADPU.edu.az", url: "https://adpu.edu.az/index.php/az/?format=feed&type=rss" },
  { name: "ADPU.edu.az (WP)", url: "https://adpu.edu.az/feed/" },
  { name: "Azertag.az", url: "https://azertag.az/rss" },
  { name: "Mektebgushesi.az", url: "https://www.mektebgushesi.az/feed/" },
  { name: "Mektebgushesi.az (ADPU)", url: "https://www.mektebgushesi.az/?s=ADPU&feed=rss2" },
  { name: "Tehsil365.news", url: "https://tehsil365.news/feed/" },
  { name: "Tehsil365.news (ADPU)", url: "https://tehsil365.news/?s=ADPU&feed=rss2" },
  { name: "Innews.az", url: "https://innews.az/feed/" },
  { name: "Innews.az (ADPU)", url: "https://innews.az/?s=ADPU&feed=rss2" },
  { name: "Muallim.edu.az", url: "https://muallim.edu.az/feed/" },
  { name: "Muallim.edu.az (ADPU)", url: "https://muallim.edu.az/?s=ADPU&feed=rss2" },
  { name: "Xalqqazeti.az", url: "https://xalqqazeti.az/az/rss" },
  { name: "Report.az", url: "https://report.az/rss" },
  { name: "APA.az", url: "https://apa.az/az/rss" },
  { name: "Trend.az", url: "https://www.trend.az/feeds/index.rss" },
  { name: "Modern.az", url: "https://modern.az/rss" },
  { name: "Qafqazinfo.az", url: "https://qafqazinfo.az/rss" },
  { name: "AzEdu.az", url: "https://azedu.az/rss" },
  { name: "Publika.az", url: "https://publika.az/rss.php" },
  { name: "Lent.az", url: "https://lent.az/rss" },
  { name: "Musavat.com", url: "https://musavat.com/rss" },
  { name: "Axar.az", url: "https://axar.az/rss" },
  { name: "Baku.ws", url: "https://baku.ws/rss.xml" },
  { name: "Sonxeber.az", url: "https://sonxeber.az/rss" },
  { name: "Metbuat.az", url: "https://metbuat.az/rss" },
  { name: "Anadolu Ajansı (TR)", url: "https://www.aa.com.tr/tr/rss/default?cat=egitim" },
  { name: "TRT Haber (TR)", url: "https://www.trthaber.com/egitim_articles.rss" },
  { name: "NTV (TR)", url: "https://www.ntv.com.tr/egitim.rss" },
  { name: "Hürriyet (TR)", url: "https://www.hurriyet.com.tr/rss/egitim" },
  { name: "University World News (INT)", url: "https://www.universityworldnews.com/rss.php" },
  { name: "Times Higher Education (INT)", url: "https://www.timeshighereducation.com/rss.xml" }
];

// Yerli və xarici HTML / Axtarış mənbələri
var HTML_SOURCES = [
  { name: "Ain.az", base: "https://ain.az", url: "https://ain.az/az/search/?q=ADPU", allowExternal: true },
  { name: "ADPU.edu.az", base: "https://adpu.edu.az", url: "https://adpu.edu.az/", allowExternal: false },
  { name: "Azertag.az", base: "https://azertag.az", url: "https://azertag.az/axtaris?query=ADPU", allowExternal: false },
  { name: "Muallim.edu.az", base: "https://muallim.edu.az", url: "https://muallim.edu.az/axtaris?query=ADPU", allowExternal: false },
  { name: "Xalqqazeti.az", base: "https://xalqqazeti.az", url: "https://xalqqazeti.az/az/search?q=ADPU", allowExternal: false },
  { name: "Tehsil365.news", base: "https://tehsil365.news", url: "https://tehsil365.news/?s=ADPU", allowExternal: false },
  { name: "Innews.az", base: "https://innews.az", url: "https://innews.az/?s=ADPU", allowExternal: false },
  { name: "Mektebgushesi.az", base: "https://www.mektebgushesi.az", url: "https://www.mektebgushesi.az/?s=ADPU", allowExternal: false },
  { name: "Report.az", base: "https://report.az", url: "https://report.az/axtaris?query=ADPU", allowExternal: false },
  { name: "Modern.az", base: "https://modern.az", url: "https://modern.az/az/search?q=ADPU", allowExternal: false },
  { name: "Qafqazinfo.az", base: "https://qafqazinfo.az", url: "https://qafqazinfo.az/search?q=ADPU", allowExternal: false },
  { name: "AzEdu.az", base: "https://azedu.az", url: "https://azedu.az/az/search?q=ADPU", allowExternal: false }
];

var AZ_MONTHS = {
  "yanvar": "01", "fevral": "02", "mart": "03", "aprel": "04",
  "may": "05", "iyun": "06", "iyul": "07", "avqust": "08",
  "sentyabr": "09", "oktyabr": "10", "noyabr": "11", "dekabr": "12"
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function cleanText(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, function (_, dec) {
      return String.fromCharCode(Number(dec));
    })
    .replace(/&#x([0-9a-f]+);/gi, function (_, hex) {
      return String.fromCharCode(parseInt(hex, 16));
    })
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&ndash;|&mdash;/gi, "-")
    .replace(/&hellip;/gi, "...")
    .replace(/\[\.\.\.\]/g, "...")
    .replace(/The post[\s\S]*?first appeared on[\s\S]*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function norm(s) {
  return cleanText(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isAdpuRelated(title, snippet, url) {
  var combined = String(title || "") + " " + String(snippet || "") + " " + String(url || "");
  for (var i = 0; i < ADPU_PATTERNS.length; i++) {
    if (ADPU_PATTERNS[i].test(combined)) return true;
  }
  return false;
}

function extractTag(xmlBlock, tagName) {
  var re = new RegExp("<" + tagName + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + tagName + ">", "i");
  var m = xmlBlock.match(re);
  return m ? cleanText(m[1]) : "";
}

function getDomainName(urlStr, fallback) {
  try {
    var u = new URL(urlStr);
    return u.hostname.replace(/^www\./i, "");
  } catch (e) {
    return fallback || "Mənbə";
  }
}

function toDayKey(ts) {
  var d = new Date(ts);
  var y = d.getUTCFullYear();
  var m = String(d.getUTCMonth() + 1).padStart(2, "0");
  var day = String(d.getUTCDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

function parseDateInfo(raw) {
  var s = String(raw || "").trim();
  if (!s) return null;

  var direct = Date.parse(s);
  if (!isNaN(direct) && direct > 946684800000) {
    var dObj = new Date(direct);
    // Gələcək tarix görünərsə cari ilə (2026) uyğunlaşdır
    if (dObj.getUTCFullYear() > 2026) {
      dObj.setUTCFullYear(2026);
    }
    var fixedTs = dObj.getTime();
    return { iso: dObj.toISOString(), ts: fixedTs, dayKey: toDayKey(fixedTs) };
  }

  var dmy = s.match(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/);
  if (dmy) {
    var yr1 = Number(dmy[3]) > 2026 ? "2026" : dmy[3];
    var iso1 = yr1 + "-" + dmy[2].padStart(2, "0") + "-" + dmy[1].padStart(2, "0") + "T12:00:00Z";
    var t1 = Date.parse(iso1);
    if (!isNaN(t1)) return { iso: iso1, ts: t1, dayKey: toDayKey(t1) };
  }

  var azm = norm(s).match(/\b(\d{1,2})\s+(yanvar|fevral|mart|aprel|may|iyun|iyul|avqust|sentyabr|oktyabr|noyabr|dekabr)(?:\s+(20\d{2}))?\b/);
  if (azm) {
    var yr2 = azm[3] && Number(azm[3]) <= 2026 ? azm[3] : "2026";
    var mon = AZ_MONTHS[azm[2]] || "01";
    var day = azm[1].padStart(2, "0");
    var iso2 = yr2 + "-" + mon + "-" + day + "T12:00:00Z";
    var t2 = Date.parse(iso2);
    if (!isNaN(t2)) return { iso: iso2, ts: t2, dayKey: toDayKey(t2) };
  }

  return null;
}

function parseFeedItems(xmlText, fallbackSource) {
  var items = [];
  var blocks = xmlText.match(/<(?:item|entry)\b[\s\S]*?<\/(?:item|entry)>/gi) || [];

  for (var i = 0; i < blocks.length; i++) {
    var block = blocks[i];
    var title = extractTag(block, "title");
    var link = extractTag(block, "link");
    if (!link) {
      var hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
      if (hrefMatch) link = hrefMatch[1].trim();
    }
    var pubRaw = extractTag(block, "pubDate") || extractTag(block, "published") || extractTag(block, "updated");
    var desc = extractTag(block, "description") || extractTag(block, "summary") || extractTag(block, "content:encoded");
    var sourceTag = extractTag(block, "source");

    if (!link || link.indexOf("http") !== 0) continue;
    if (!title) title = link;
    if (!isAdpuRelated(title, desc, link)) continue;

    var sourceName = sourceTag || getDomainName(link, fallbackSource);
    var dt = parseDateInfo(pubRaw) || parseDateInfo(desc);
    var nowTs = Date.now();
    var finalTs = dt ? dt.ts : nowTs;
    var finalIso = dt ? dt.iso : new Date(finalTs).toISOString();

    items.push({
      url: link,
      title: title,
      snippet: desc || title,
      source: sourceName,
      published_at: finalIso,
      day_key: toDayKey(finalTs),
      timestamp: finalTs,
      engine: sourceName
    });
  }

  return items;
}

function parseHtmlLinks(htmlText, sourceObj) {
  var items = [];
  var anchorRegex = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  var match;

  while ((match = anchorRegex.exec(htmlText)) !== null) {
    var href = match[1].trim();
    var text = cleanText(match[2]);
    if (!text || text.length < 16) continue;

    if (href.indexOf("/") === 0) {
      href = sourceObj.base + href;
    }
    if (href.indexOf("http") !== 0) continue;
    if (!sourceObj.allowExternal && href.indexOf(sourceObj.base) !== 0) continue;
    if (/\/(search|axtaris|tag|category|page|login|register)\b/i.test(href)) continue;
    if (!isAdpuRelated(text, "", href)) continue;

    var around = cleanText(htmlText.
