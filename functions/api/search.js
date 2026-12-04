var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

var ADPU_PATTERNS = [
  /\badpu\b/i,
  /pedaqoji universitet/i,
  /adpu\.edu\.az/i,
  /adpu-nun|adpu-da|adpu-ya|adpu-dan|adpu-nu/i
];

var RSS_SOURCES = [
  { name: "Google News (ADPU TR-AZ)", url: "https://news.google.com/rss/search?q=%22ADPU%22+OR+%22Pedaqoji+Universiteti%22&hl=tr&gl=AZ&ceid=AZ:tr" },
  { name: "Google News (ADPU EN-AZ)", url: "https://news.google.com/rss/search?q=%22ADPU%22+OR+%22Az%C9%99rbaycan+D%C3%B6vl%C9%99t+Pedaqoji+Universiteti%22&hl=en&gl=AZ&ceid=AZ:en" },
  { name: "Google News (ADPU RU-AZ)", url: "https://news.google.com/rss/search?q=ADPU+OR+%22%D0%90%D0%93%D0%9F%D0%A3%22&hl=ru&gl=AZ&ceid=AZ:ru" },
  { name: "Oxu.az", url: "https://oxu.az/rss" },
  { name: "Report.az", url: "https://report.az/rss" },
  { name: "APA.az", url: "https://apa.az/az/rss" },
  { name: "Trend.az", url: "https://www.trend.az/feeds/index.rss" },
  { name: "Modern.az", url: "https://modern.az/rss" },
  { name: "Teleqraf.com", url: "https://teleqraf.com/rss" },
  { name: "Qafqazinfo.az", url: "https://qafqazinfo.az/rss" },
  { name: "Azertag.az", url: "https://azertag.az/rss" },
  { name: "525.az", url: "https://525.az/rss" },
  { name: "Mektebgushesi.az", url: "https://mektebgushesi.az/feed/" },
  { name: "AzEdu.az", url: "https://azedu.az/rss" },
  { name: "Muallim.edu.az", url: "https://muallim.edu.az/rss" }
];

var STOP_WORDS = {
  "ve": 1, "və": 1, "ile": 1, "ilə": 1, "bu": 1, "bir": 1, "da": 1, "de": 1, "də": 1,
  "ucun": 1, "üçün": 1, "gore": 1, "görə": 1, "haqqinda": 1, "haqqında": 1, "olan": 1,
  "ki": 1, "ya": 1, "hem": 1, "həm": 1, "en": 1, "ən": 1, "daha": 1, "cox": 1, "çox": 1,
  "az": 1, "her": 1, "hər": 1, "onu": 1, "onun": 1, "onlar": 1, "bunu": 1, "bunun": 1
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

function decodeXml(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function norm(s) {
  return String(s || "")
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
  return m ? decodeXml(m[1]) : "";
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
    var pubDate = extractTag(block, "pubDate") || extractTag(block, "published") || extractTag(block, "updated");
    var desc = extractTag(block, "description") || extractTag(block, "summary") || extractTag(block, "content:encoded");
    var sourceTag = extractTag(block, "source");

    if (!link || link.indexOf("http") !== 0) continue;
    if (!title) title = link;

    var sourceName = sourceTag || fallbackSource;
    if (!isAdpuRelated(title, desc, link)) continue;

    items.push({
      url: link,
      title: title,
      snippet: desc || title,
      source: sourceName,
      published_at: pubDate || "",
      engine: sourceName
    });
  }

  return items;
}

async function fetchSingleFeed(feed) {
  try {
    var r = await fetch(feed.url, {
      headers: {
        "user-agent": UA,
        "accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"
      },
      signal: AbortSignal.timeout(7000)
    });
    if (!r.ok) {
      return { name: feed.name, status: r.status, items: [] };
    }
    var xml = await r.text();
    var items = parseFeedItems(xml, feed.name);
    return { name: feed.name, status: r.status, items: items };
  } catch (e) {
    return { name: feed.name, status: 0, items: [] };
  }
}

async function collectAdpuNews() {
  var tasks = [];
  for (var i = 0; i < RSS_SOURCES.length; i++) {
    tasks.push(fetchSingleFeed(RSS_SOURCES[i]));
  }
  var settled = await Promise.all(tasks);
  var all = [];
  var feedStats = [];

  for (var j = 0; j < settled.length; j++) {
    var res = settled[j];
    feedStats.push(res.name + ":" + res.status + "(" + res.items.length + ")");
    for (var k = 0; k < res.items.length; k++) {
      all.push(res.items[k]);
    }
  }
  return { items: all, feedStats: feedStats };
}

async function saveToDb(db, articles) {
  if (!db || !articles || !articles.length) return 0;
  var saved = 0;
  for (var i = 0; i < articles.length; i++) {
    var a = articles[i];
    try {
      await db
        .prepare(
          "INSERT OR IGNORE INTO articles (url, title, snippet, source, published_at) VALUES (?1, ?2, ?3, ?4, ?5)"
        )
        .bind(a.url, a.title, a.snippet, a.source, a.published_at)
        .run();
      saved++;
    } catch (e) {
      // ignore duplicate
    }
  }
  return saved;
}

async function queryDbArticles(db, q) {
  if (!db) return [];
  try {
    var tokens = norm(q).split(" ").filter(function (w) {
      return w.length > 2 && !STOP_WORDS[w];
    });
    var rows = [];
    if (tokens.length > 0) {
      var like1 = "%" + tokens[0] + "%";
      var res = await db
        .prepare(
          "SELECT url, title, snippet, source, published_at FROM articles WHERE title LIKE ?1 OR snippet LIKE ?1 ORDER BY id DESC LIMIT 120"
        )
        .bind(like1)
        .all();
      rows = (res && res.results) || [];
    }
    if (!rows.length) {
      var fallbackRes = await db
        .prepare("SELECT url, title, snippet, source, published_at FROM articles ORDER BY id DESC LIMIT 80")
        .all();
      rows = (fallbackRes && fallbackRes.results) || [];
    }

    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!isAdpuRelated(r.title, r.snippet, r.url)) continue;
      out.push({
        url: r.url,
        title: r.title,
        snippet: r.snippet || r.title,
        source: r.source || "ADPU Bazası",
        published_at: r.published_at || "",
        engine: r.source || "ADPU Bazası"
      });
    }
    return out;
  } catch (e) {
    return [];
  }
}

function scoreResult(query, title, snippet) {
  var qTokens = norm(query).split(" ").filter(function (w) {
    return w.length > 2 && !STOP_WORDS[w];
  });
  if (!qTokens.length) return 60;

  var tNorm = norm(title);
  var sNorm = norm(snippet);
  var titleHits = 0;
  var snippetHits = 0;

  for (var i = 0; i < qTokens.length; i++) {
    var tok = qTokens[i];
    if (tNorm.indexOf(tok) !== -1) titleHits++;
    if (sNorm.indexOf(tok) !== -1) snippetHits++;
  }

  var titleRatio = titleHits / qTokens.length;
  var snippetRatio = snippetHits / qTokens.length;
  var rawScore = (titleRatio * 0.7 + snippetRatio * 0.3) * 100;
  if (titleRatio >= 0.5) rawScore += 12;

  return Math.max(20, Math.min(99, Math.round(rawScore)));
}

export async function onRequest(context) {
  try {
    var reqUrl = new URL(context.request.url);
    var q = (reqUrl.searchParams.get("q") || "").trim();
    var limit = Number(reqUrl.searchParams.get("limit") || 40);

    if (context.request.method === "POST") {
      var body = await context.request.json().catch(function () {
        return {};
      });
      q = String(body.q || body.query || q).trim();
      limit = Number(body.limit || limit);
    }

    if (!q) {
      return json({ error: "Axtarış mətni və ya xəbər başlığı boşdur.", results: [] }, 400);
    }

    var db = context.env && context.env.DB ? context.env.DB : null;

    var collected = await collectAdpuNews();
    var liveArticles = collected.items;

    if (db && liveArticles.length > 0) {
      await saveToDb(db, liveArticles);
    }

    var dbArticles = await queryDbArticles(db, q);
    var combinedRaw = liveArticles.concat(dbArticles);

    var seen = {};
    var results = [];

    for (var i = 0; i < combinedRaw.length; i++) {
      var item = combinedRaw[i];
      if (!item.url || seen[item.url]) continue;
      if (!isAdpuRelated(item.title, item.snippet, item.url)) continue;
      seen[item.url] = 1;

      var title = item.title || item.url;
      var snippet = item.snippet || "";
      results.push({
        title: title,
        url: item.url,
        snippet: snippet,
        content: snippet,
        source: item.source,
        published_at: item.published_at || "",
        engine: item.engine || item.source || "ADPU Bazası",
        score: scoreResult(q, title, snippet)
      });
    }

    results.sort(function (a, b) {
      return b.score - a.score;
    });

    if (results.length > limit) {
      results = results.slice(0, limit);
    }

    return json({
      query: q,
      dbConnected: Boolean(db),
      totalCollected: liveArticles.length,
      feedStats: collected.feedStats,
      results: results
    });
  } catch (err) {
    return json(
      { error: (err && err.message) || "Axtarış zamanı xəta baş verdi.", results: [] },
      500
    );
  }
}
