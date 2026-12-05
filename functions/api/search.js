var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

var ADPU_PATTERNS = [
  /\badpu\b/i,
  /pedaqoji universitet/i,
  /adpu\.edu\.az/i,
  /adpu-nun|adpu-da|adpu-ya|adpu-dan|adpu-nu/i
];

// Əsas RSS və WordPress axtarış lentləri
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

// ain.az və digər əsas portalların HTML axtarış səhifələri
var HTML_SEARCH_SOURCES = [
  { name: "Ain.az", base: "https://ain.az", url: "https://ain.az/az/search/?q=ADPU", allowExternal: true },
  { name: "ADPU.edu.az", base: "https://adpu.edu.az", url: "https://adpu.edu.az/", allowExternal: false },
  { name: "Azertag.az", base: "https://azertag.az", url: "https://azertag.az/axtaris?query=ADPU", allowExternal: false },
  { name: "Muallim.edu.az", base: "https://muallim.edu.az", url: "https://muallim.edu.az/axtaris?query=ADPU", allowExternal: false },
  { name: "Muallim.edu.az (Search)", base: "https://muallim.edu.az", url: "https://muallim.edu.az/search?q=ADPU", allowExternal: false },
  { name: "Xalqqazeti.az", base: "https://xalqqazeti.az", url: "https://xalqqazeti.az/az/search?q=ADPU", allowExternal: false },
  { name: "Xalqqazeti.az (Axtaris)", base: "https://xalqqazeti.az", url: "https://xalqqazeti.az/az/axtaris?query=ADPU", allowExternal: false },
  { name: "Tehsil365.news", base: "https://tehsil365.news", url: "https://tehsil365.news/?s=ADPU", allowExternal: false },
  { name: "Innews.az", base: "https://innews.az", url: "https://innews.az/?s=ADPU", allowExternal: false },
  { name: "Mektebgushesi.az", base: "https://www.mektebgushesi.az", url: "https://www.mektebgushesi.az/?s=ADPU", allowExternal: false }
];

var STOP_WORDS = {
  "ve": 1, "və": 1, "ile": 1, "ilə": 1, "bu": 1, "bir": 1, "da": 1, "de": 1, "də": 1,
  "ucun": 1, "üçün": 1, "gore": 1, "görə": 1, "haqqinda": 1, "haqqında": 1, "olan": 1,
  "ki": 1, "ya": 1, "hem": 1, "həm": 1, "en": 1, "ən": 1, "daha": 1, "cox": 1, "çox": 1,
  "az": 1, "her": 1, "hər": 1, "onu": 1, "onun": 1, "onlar": 1, "bunu": 1, "bunun": 1
};

var GENERIC_NEWS_WORDS = {
  "adpu": 1, "adpunun": 1, "adpuda": 1, "adpuya": 1, "adpudan": 1,
  "azerbaycan": 1, "dovlet": 1, "pedaqoji": 1, "universiteti": 1, "universitetinin": 1,
  "universitetinde": 1, "universitetine": 1, "kecirilib": 1, "teskil": 1, "olunub": 1,
  "movzusunda": 1, "uzre": 1, "baki": 1, "barede": 1, "bildirilib": 1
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
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getSpecificTokens(text) {
  var all = norm(text).split(" ").filter(function (w) {
    return w.length > 2 && !STOP_WORDS[w];
  });
  var specific = [];
  var seen = {};
  for (var i = 0; i < all.length; i++) {
    var tok = all[i];
    if (GENERIC_NEWS_WORDS[tok] || seen[tok]) continue;
    seen[tok] = 1;
    specific.push(tok.length >= 6 ? tok.slice(0, 5) : tok);
  }
  return specific;
}

function isGeneralAdpuQuery(q) {
  return getSpecificTokens(q).length === 0;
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

function getDomainName(urlStr, fallback) {
  try {
    var u = new URL(urlStr);
    return u.hostname.replace(/^www\./i, "");
  } catch (e) {
    return fallback || "Mənbə";
  }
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

    var sourceName = sourceTag || getDomainName(link, fallbackSource);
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

function parseHtmlLinks(htmlText, sourceObj) {
  var items = [];
  var anchorRegex = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  var match;

  while ((match = anchorRegex.exec(htmlText)) !== null) {
    var href = match[1].trim();
    var text = decodeXml(match[2]);
    if (!text || text.length < 18) continue;

    if (href.indexOf("/") === 0) {
      href = sourceObj.base + href;
    }
    if (href.indexOf("http") !== 0) continue;

    if (!sourceObj.allowExternal && href.indexOf(sourceObj.base) !== 0) continue;
    if (/\/(search|axtaris|tag|category|page|login|register)\b/i.test(href)) continue;

    if (!isAdpuRelated(text, "", href)) continue;

    var detectedSource = getDomainName(href, sourceObj.name);
    items.push({
      url: href,
      title: text,
      snippet: text,
      source: detectedSource,
      published_at: "",
      engine: detectedSource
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

async function fetchHtmlSearch(src) {
  try {
    var r = await fetch(src.url, {
      headers: {
        "user-agent": UA,
        "accept": "text/html,application/xhtml+xml"
      },
      signal: AbortSignal.timeout(7000)
    });
    if (!r.ok) {
      return { name: src.name, status: r.status, items: [] };
    }
    var html = await r.text();
    var items = parseHtmlLinks(html, src);
    return { name: src.name, status: r.status, items: items };
  } catch (e) {
    return { name: src.name, status: 0, items: [] };
  }
}

async function collectAdpuNews(q) {
  var tasks = [];
  for (var i = 0; i < RSS_SOURCES.length; i++) {
    tasks.push(fetchSingleFeed(RSS_SOURCES[i]));
  }
  for (var j = 0; j < HTML_SEARCH_SOURCES.length; j++) {
    tasks.push(fetchHtmlSearch(HTML_SEARCH_SOURCES[j]));
  }

  // Konkret xəbər axtarılırsa, hədəf saytlarda və ain.az-da onun əsas açar sözləri ilə də axtarış et
  var spec = getSpecificTokens(q);
  if (spec.length > 0) {
    var kwQuery = encodeURIComponent("ADPU " + spec.slice(0, 3).join(" "));
    var shortKw = encodeURIComponent(spec.slice(0, 3).join(" "));

    tasks.push(
      fetchHtmlSearch({
        name: "Ain.az (Query)",
        base: "https://ain.az",
        url: "https://ain.az/az/search/?q=" + kwQuery,
        allowExternal: true
      })
    );
    tasks.push(
      fetchSingleFeed({
        name: "Mektebgushesi.az (Query)",
        url: "https://www.mektebgushesi.az/?s=" + kwQuery + "&feed=rss2"
      })
    );
    tasks.push(
      fetchSingleFeed({
        name: "Tehsil365.news (Query)",
        url: "https://tehsil365.news/?s=" + kwQuery + "&feed=rss2"
      })
    );
    tasks.push(
      fetchSingleFeed({
        name: "Innews.az (Query)",
        url: "https://innews.az/?s=" + kwQuery + "&feed=rss2"
      })
    );
    tasks.push(
      fetchHtmlSearch({
        name: "Azertag.az (Query)",
        base: "https://azertag.az",
        url: "https://azertag.az/axtaris?query=" + shortKw,
        allowExternal: false
      })
    );
    tasks.push(
      fetchHtmlSearch({
        name: "Xalqqazeti.az (Query)",
        base: "https://xalqqazeti.az",
        url: "https://xalqqazeti.az/az/search?q=" + shortKw,
        allowExternal: false
      })
    );
  }

  var settled = await Promise.all(tasks);
  var all = [];
  var feedStats = [];

  for (var k = 0; k < settled.length; k++) {
    var res = settled[k];
    if (res.items.length > 0 || res.status === 200) {
      feedStats.push(res.name + ":" + res.status + "(" + res.items.length + ")");
    }
    for (var m = 0; m < res.items.length; m++) {
      all.push(res.items[m]);
    }
  }
  return { items: all, feedStats: feedStats };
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

async function queryDbArticles(db) {
  if (!db) return [];
  try {
    var allRes = await db
      .prepare("SELECT url, title, snippet, source, published_at FROM articles ORDER BY id DESC LIMIT 300")
      .all();
    var rows = (allRes && allRes.results) || [];

    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!isAdpuRelated(r.title, r.snippet, r.url)) continue;
      out.push({
        url: r.url,
        title: decodeXml(r.title),
        snippet: decodeXml(r.snippet || r.title),
        source: r.source || getDomainName(r.url, "ADPU Bazası"),
        published_at: r.published_at || "",
        engine: r.source || getDomainName(r.url, "ADPU Bazası")
      });
    }
    return out;
  } catch (e) {
    return [];
  }
}

function scoreSpecificMatch(query, title, snippet) {
  if (isGeneralAdpuQuery(query)) {
    return 95;
  }

  var specTokens = getSpecificTokens(query);
  if (!specTokens.length) return 50;

  var tNorm = norm(title);
  var sNorm = norm(snippet);
  var titleHits = 0;
  var anyHits = 0;

  for (var i = 0; i < specTokens.length; i++) {
    var tok = specTokens[i];
    var inTitle = tNorm.indexOf(tok) !== -1;
    var inSnippet = sNorm.indexOf(tok) !== -1;
    if (inTitle) titleHits++;
    if (inTitle || inSnippet) anyHits++;
  }

  if (anyHits === 0) return 0;

  var titleRatio = titleHits / specTokens.length;
  var anyRatio = anyHits / specTokens.length;
  var rawScore = (titleRatio * 0.6 + anyRatio * 0.4) * 100;

  if (anyHits >= 2) rawScore += 15;
  else if (anyHits === 1) rawScore += 12;

  return Math.max(22, Math.min(99, Math.round(rawScore)));
}

export async function onRequest(context) {
  try {
    var reqUrl = new URL(context.request.url);
    var q = (reqUrl.searchParams.get("q") || "").trim();
    var limit = Number(reqUrl.searchParams.get("limit") || 60);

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
    var generalMode = isGeneralAdpuQuery(q);

    var collected = await collectAdpuNews(q);
    var liveArticles = collected.items;

    if (db && liveArticles.length > 0) {
      await saveToDb(db, liveArticles);
    }

    var dbArticles = await queryDbArticles(db);
    var combinedRaw = liveArticles.concat(dbArticles);

    var seen = {};
    var results = [];
    var minScore = generalMode ? 1 : 22;

    for (var i = 0; i < combinedRaw.length; i++) {
      var item = combinedRaw[i];
      if (!item.url || seen[item.url]) continue;
      if (!isAdpuRelated(item.title, item.snippet, item.url)) continue;
      seen[item.url] = 1;

      var title = decodeXml(item.title || item.url);
      var snippet = decodeXml(item.snippet || "");
      var score = scoreSpecificMatch(q, title, snippet);

      if (score < minScore) continue;

      results.push({
        title: title,
        url: item.url,
        snippet: snippet,
        content: snippet,
        source: item.source,
        published_at: item.published_at || "",
        engine: item.engine || item.source || "ADPU Bazası",
        score: score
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
      mode: generalMode ? "all_adpu_news" : "specific_article_match",
      dbConnected: Boolean(db),
      totalCollected: liveArticles.length,
      feedStats: collected.feedStats,
      results
