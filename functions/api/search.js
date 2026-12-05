var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

var ADPU_PATTERNS = [
  /\badpu\b/i,
  /pedaqoji universitet/i,
  /adpu\.edu\.az/i,
  /adpu-nun|adpu-da|adpu-ya|adpu-dan|adpu-nu/i
];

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
  { name: "AzEdu.az", url: "https://azedu.az/rss" }
];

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
  { name: "Modern.az", base: "https://modern.az", url: "https://modern.az/az/search?q=ADPU", allowExternal: false }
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

function parseDateInfo(raw) {
  var s = String(raw || "").trim();
  if (!s) return null;

  var direct = Date.parse(s);
  if (!isNaN(direct) && direct > 946684800000) {
    return { iso: new Date(direct).toISOString(), ts: direct };
  }

  var dmy = s.match(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/);
  if (dmy) {
    var iso1 = dmy[3] + "-" + dmy[2].padStart(2, "0") + "-" + dmy[1].padStart(2, "0") + "T12:00:00Z";
    var t1 = Date.parse(iso1);
    if (!isNaN(t1)) return { iso: iso1, ts: t1 };
  }

  var azm = norm(s).match(/\b(\d{1,2})\s+(yanvar|fevral|mart|aprel|may|iyun|iyul|avqust|sentyabr|oktyabr|noyabr|dekabr)(?:\s+(20\d{2}))?\b/);
  if (azm) {
    var year = azm[3] || String(new Date().getFullYear());
    var mon = AZ_MONTHS[azm[2]] || "01";
    var day = azm[1].padStart(2, "0");
    var iso2 = year + "-" + mon + "-" + day + "T12:00:00Z";
    var t2 = Date.parse(iso2);
    if (!isNaN(t2)) return { iso: iso2, ts: t2 };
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
    var nowIso = new Date().toISOString();

    items.push({
      url: link,
      title: title,
      snippet: desc || title,
      source: sourceName,
      published_at: dt ? dt.iso : nowIso,
      timestamp: dt ? dt.ts : Date.now(),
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
    if (!text || text.length < 18) continue;

    if (href.indexOf("/") === 0) {
      href = sourceObj.base + href;
    }
    if (href.indexOf("http") !== 0) continue;
    if (!sourceObj.allowExternal && href.indexOf(sourceObj.base) !== 0) continue;
    if (/\/(search|axtaris|tag|category|page|login|register)\b/i.test(href)) continue;
    if (!isAdpuRelated(text, "", href)) continue;

    var around = cleanText(htmlText.slice(Math.max(0, match.index - 160), match.index + match[0].length + 220));
    var dt = parseDateInfo(around);
    var nowIso = new Date().toISOString();
    var detectedSource = getDomainName(href, sourceObj.name);

    items.push({
      url: href,
      title: text,
      snippet: text,
      source: detectedSource,
      published_at: dt ? dt.iso : nowIso,
      timestamp: dt ? dt.ts : Date.now(),
      engine: detectedSource
    });
  }

  return items;
}

async function fetchFeed(feed) {
  try {
    var r = await fetch(feed.url, {
      headers: {
        "user-agent": UA,
        "accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"
      },
      signal: AbortSignal.timeout(7000)
    });
    if (!r.ok) return [];
    var xml = await r.text();
    return parseFeedItems(xml, feed.name);
  } catch (e) {
    return [];
  }
}

async function fetchHtml(src) {
  try {
    var r = await fetch(src.url, {
      headers: {
        "user-agent": UA,
        "accept": "text/html,application/xhtml+xml"
      },
      signal: AbortSignal.timeout(7000)
    });
    if (!r.ok) return [];
    var html = await r.text();
    return parseHtmlLinks(html, src);
  } catch (e) {
    return [];
  }
}

async function collectAllAdpuNews() {
  var tasks = [];
  for (var i = 0; i < RSS_SOURCES.length; i++) {
    tasks.push(fetchFeed(RSS_SOURCES[i]));
  }
  for (var j = 0; j < HTML_SOURCES.length; j++) {
    tasks.push(fetchHtml(HTML_SOURCES[j]));
  }

  var settled = await Promise.all(tasks);
  var out = [];
  for (var k = 0; k < settled.length; k++) {
    for (var m = 0; m < settled[k].length; m++) {
      out.push(settled[k][m]);
    }
  }
  return out;
}

async function saveToDb(db, articles) {
  if (!db || !articles || !articles.length) return;
  for (var i = 0; i < articles.length; i++) {
    var a = articles[i];
    try {
      await db
        .prepare(
          "INSERT OR IGNORE INTO articles (url, title, snippet, source, published_at) VALUES (?1, ?2, ?3, ?4, ?5)"
        )
        .bind(a.url, a.title, a.snippet, a.source, a.published_at)
        .run();
    } catch (e) {}
  }
}

async function readArchiveFromDb(db) {
  if (!db) return [];
  try {
    var res = await db
      .prepare("SELECT id, url, title, snippet, source, published_at, created_at FROM articles ORDER BY id DESC LIMIT 1000")
      .all();
    var rows = (res && res.results) || [];
    var out = [];

    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!isAdpuRelated(r.title, r.snippet, r.url)) continue;
      var dt = parseDateInfo(r.published_at) || parseDateInfo(r.created_at);
      var ts = dt ? dt.ts : (Date.now() - i * 1000);

      out.push({
        url: r.url,
        title: cleanText(r.title),
        snippet: cleanText(r.snippet || r.title),
        source: r.source || getDomainName(r.url, "ADPU Arxivi"),
        published_at: dt ? dt.iso : (r.published_at || r.created_at || ""),
        timestamp: ts,
        engine: r.source || getDomainName(r.url, "ADPU Arxivi")
      });
    }
    return out;
  } catch (e) {
    return [];
  }
}

function matchesQuery(q, title, snippet) {
  var nq = norm(q);
  if (!nq || nq === "adpu") return true;

  var haystack = norm(title + " " + snippet);
  if (haystack.indexOf(nq) !== -1) return true;

  var words = nq.split(" ").filter(function (w) {
    return w.length >= 3 && w !== "adpu";
  });
  if (!words.length) return true;

  for (var i = 0; i < words.length; i++) {
    var stem = words[i].length >= 6 ? words[i].slice(0, 5) : words[i];
    if (haystack.indexOf(stem) !== -1) return true;
  }
  return false;
}

export async function onRequest(context) {
  try {
    var reqUrl = new URL(context.request.url);
    var q = (reqUrl.searchParams.get("q") || "").trim();
    var limit = Number(reqUrl.searchParams.get("limit") || 150);

    if (context.request.method === "POST") {
      var body = await context.request.json().catch(function () {
        return {};
      });
      q = String(body.q || body.query || q).trim();
      limit = Number(body.limit || limit);
    }

    if (!q) {
      return json({ error: "Axtarış mətni boşdur.", results: [] }, 400);
    }

    var db = context.env && context.env.DB ? context.env.DB : null;

    var liveItems = await collectAllAdpuNews();
    if (db && liveItems.length > 0) {
      await saveToDb(db, liveItems);
    }

    var dbItems = await readArchiveFromDb(db);
    var combined = liveItems.concat(dbItems);

    var seen = {};
    var archive = [];

    for (var i = 0; i < combined.length; i++) {
      var item = combined[i];
      if (!item.url || seen[item.url]) continue;
      if (!isAdpuRelated(item.title, item.snippet, item.url)) continue;
      seen[item.url] = 1;

      var title = cleanText(item.title || item.url);
      var snippet = cleanText(item.snippet || "");

      if (!matchesQuery(q, title, snippet)) continue;

      archive.push({
        title: title,
        url: item.url,
        snippet: snippet,
        content: snippet,
        source: item.source,
        published_at: item.published_at || "",
        timestamp: item.timestamp || 0,
        engine: item.engine || item.source || "ADPU Arxivi"
      });
    }

    // Tam ain.az kimi: yalnız tarix üzrə (ən yenidən köhnəyə)
    archive.sort(function (a, b) {
      return (b.timestamp || 0) - (a.timestamp || 0);
    });

    if (archive.length > limit) {
      archive = archive.slice(0, limit);
    }

    return json({
      query: q,
      dbConnected: Boolean(db),
      total: archive.length,
      results: archive
    });
  } catch (err) {
    return json(
      { error: (err && err.message) || "Xəta baş verdi.", results: [] },
      500
    );
  }
}
