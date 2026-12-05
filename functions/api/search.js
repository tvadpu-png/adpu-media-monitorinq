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

var BASE_HTML_SOURCES = [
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

// Həm kök, həm də orijinal sözü qaytarır ki, saytlara tək-tək güclü söz göndərək
function extractSearchKeywords(text) {
  var rawWords = String(text || "").split(/\s+/);
  var list = [];
  var seen = {};

  for (var i = 0; i < rawWords.length; i++) {
    var cleanWord = rawWords[i].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    var n = norm(cleanWord);
    if (!n || n.length < 4) continue;
    if (STOP_WORDS[n] || GENERIC_NEWS_WORDS[n] || seen[n]) continue;
    seen[n] = 1;

    var stem = n.length >= 6 ? n.slice(0, 5) : n;
    var weight = n.length;
    if (/^[\p{Lu}]/u.test(cleanWord)) weight += 5;

    list.push({
      raw: cleanWord,
      norm: n,
      stem: stem,
      weight: weight
    });
  }

  list.sort(function (a, b) {
    return b.weight - a.weight;
  });

  return list;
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

function detectDateFromText(text) {
  var s = String(text || "");
  // 1) Standart Date.parse (RSS pubDate və ya ISO tarix)
  var direct = Date.parse(s);
  if (!isNaN(direct) && direct > 946684800000) {
    return { iso: new Date(direct).toISOString(), ts: direct };
  }

  // 2) DD.MM.YYYY və ya YYYY-MM-DD
  var dmy = s.match(/\b(\d{1,2})\.(\d{1,2})\.(20\d{2})\b/);
  if (dmy) {
    var iso1 = dmy[3] + "-" + dmy[2].padStart(2, "0") + "-" + dmy[1].padStart(2, "0") + "T12:00:00Z";
    var t1 = Date.parse(iso1);
    if (!isNaN(t1)) return { iso: iso1, ts: t1 };
  }

  // 3) "4 dekabr" və ya "4 dekabr 2026"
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
    var pubDateRaw = extractTag(block, "pubDate") || extractTag(block, "published") || extractTag(block, "updated");
    var desc = extractTag(block, "description") || extractTag(block, "summary") || extractTag(block, "content:encoded");
    var sourceTag = extractTag(block, "source");

    if (!link || link.indexOf("http") !== 0) continue;
    if (!title) title = link;

    var sourceName = sourceTag || getDomainName(link, fallbackSource);
    if (!isAdpuRelated(title, desc, link)) continue;

    var parsedDate = detectDateFromText(pubDateRaw) || detectDateFromText(desc);
    var nowIso = new Date().toISOString();

    items.push({
      url: link,
      title: title,
      snippet: desc || title,
      source: sourceName,
      published_at: parsedDate ? parsedDate.iso : nowIso,
      timestamp: parsedDate ? parsedDate.ts : Date.now(),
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

    // Linkin ətrafındakı 250 simvoldan tarix axtar
    var contextSlice = htmlText.slice(Math.max(0, match.index - 150), match.index + match[0].length + 200);
    var parsedDate = detectDateFromText(decodeXml(contextSlice));
    var nowIso = new Date().toISOString();
    var detectedSource = getDomainName(href, sourceObj.name);

    items.push({
      url: href,
      title: text,
      snippet: text,
      source: detectedSource,
      published_at: parsedDate ? parsedDate.iso : nowIso,
      timestamp: parsedDate ? parsedDate.ts : Date.now(),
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
    if (!r.ok) return [];
    var xml = await r.text();
    return parseFeedItems(xml, feed.name);
  } catch (e) {
    return [];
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
    if (!r.ok) return [];
    var html = await r.text();
    return parseHtmlLinks(html, src);
  } catch (e) {
    return [];
  }
}

async function collectAdpuNews(keywords) {
  var tasks = [];
  for (var i = 0; i < RSS_SOURCES.length; i++) {
    tasks.push(fetchSingleFeed(RSS_SOURCES[i]));
  }
  for (var j = 0; j < BASE_HTML_SOURCES.length; j++) {
    tasks.push(fetchHtmlSearch(BASE_HTML_SOURCES[j]));
  }

  // Cümlə yox, ən güclü 2 TƏK açar sözlə bütün hədəf saytlarda canlı axtarış et
  var topTwo = keywords.slice(0, 2);
  for (var k = 0; k < topTwo.length; k++) {
    var singleWord = encodeURIComponent(topTwo[k].stem);
    var adpuPlusWord = encodeURIComponent("ADPU " + topTwo[k].stem);

    tasks.push(
      fetchHtmlSearch({
        name: "Ain.az",
        base: "https://ain.az",
        url: "https://ain.az/az/search/?q=" + adpuPlusWord,
        allowExternal: true
      })
    );
    tasks.push(
      fetchSingleFeed({
        name: "Mektebgushesi.az",
        url: "https://www.mektebgushesi.az/?s=" + singleWord + "&feed=rss2"
      })
    );
    tasks.push(
      fetchSingleFeed({
        name: "Tehsil365.news",
        url: "https://tehsil365.news/?s=" + singleWord + "&feed=rss2"
      })
    );
    tasks.push(
      fetchSingleFeed({
        name: "Innews.az",
        url: "https://innews.az/?s=" + singleWord + "&feed=rss2"
      })
    );
    tasks.push(
      fetchSingleFeed({
        name: "Muallim.edu.az",
        url: "https://muallim.edu.az/?s=" + singleWord + "&feed=rss2"
      })
    );
    tasks.push(
      fetchHtmlSearch({
        name: "Azertag.az",
        base: "https://azertag.az",
        url: "https://azertag.az/axtaris?query=" + singleWord,
        allowExternal: false
      })
    );
    tasks.push(
      fetchHtmlSearch({
        name: "Xalqqazeti.az",
        base: "https://xalqqazeti.az",
        url: "https://xalqqazeti.az/az/search?q=" + singleWord,
        allowExternal: false
      })
    );
  }

  var settled = await Promise.all(tasks);
  var all = [];
  for (var s = 0; s < settled.length; s++) {
    var part = settled[s];
    for (var m = 0; m < part.length; m++) {
      all.push(part[m]);
    }
  }
  return all;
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
      .prepare("SELECT id, url, title, snippet, source, published_at, created_at FROM articles ORDER BY id DESC LIMIT 500")
      .all();
    var rows = (allRes && allRes.results) || [];

    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!isAdpuRelated(r.title, r.snippet, r.url)) continue;
      var parsed = detectDateFromText(r.published_at) || detectDateFromText(r.created_at);
      var ts = parsed ? parsed.ts : Date.now() - i * 1000;
      out.push({
        url: r.url,
        title: decodeXml(r.title),
        snippet: decodeXml(r.snippet || r.title),
        source: r.source || getDomainName(r.url, "ADPU Bazası"),
        published_at: parsed ? parsed.iso : (r.published_at || r.created_at || ""),
        timestamp: ts,
        engine: r.source || getDomainName(r.url, "ADPU Bazası")
      });
    }
    return out;
  } catch (e) {
    return [];
  }
}

function evaluateMatch(keywords, title, snippet) {
  if (!keywords.length) return { matched: 0, titleMatched: 0, score: 100 };

  var tNorm = norm(title);
  var sNorm = norm(snippet);
  var matched = 0;
  var titleMatched = 0;

  for (var i = 0; i < keywords.length; i++) {
    var stem = keywords[i].stem;
    var inTitle = tNorm.indexOf(stem) !== -1;
    var inSnippet = sNorm.indexOf(stem) !== -1;
    if (inTitle) titleMatched++;
    if (inTitle || inSnippet) matched++;
  }

  var ratio = Math.round(((titleMatched * 0.65 + matched * 0.35) / keywords.length) * 100);
  return {
    matched: matched,
    titleMatched: titleMatched,
    score: matched > 0 ? Math.max(35, Math.min(99, ratio)) : 10
  };
}

export async function onRequest(context) {
  try {
    var reqUrl = new URL(context.request.url);
    var q = (reqUrl.searchParams.get("q") || "").trim();
    var limit = Number(reqUrl.searchParams.get("limit") || 100);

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
    var keywords = extractSearchKeywords(q);

    var liveArticles = await collectAdpuNews(keywords);
    if (db && liveArticles.length > 0) {
      await saveToDb(db, liveArticles);
    }

    var dbArticles = await queryDbArticles(db);
    var combinedRaw = liveArticles.concat(dbArticles);

    var seen = {};
    var results = [];

    for (var i = 0; i < combinedRaw.length; i++) {
      var item = combinedRaw[i];
      if (!item.url || seen[item.url]) continue;
      if (!isAdpuRelated(item.title, item.snippet, item.url)) continue;
      seen[item.url] = 1;

      var title = decodeXml(item.title || item.url);
      var snippet = decodeXml(item.snippet || "");
      var m = evaluateMatch(keywords, title, snippet);

      results.push({
        title: title,
        url: item.url,
        snippet: snippet,
        content: snippet,
        source: item.source,
        published_at: item.published_at || "",
        engine: item.engine || item.source || "ADPU Bazası",
        matchedKeywords: m.matched,
        titleMatched: m.titleMatched,
        timestamp: item.timestamp || 0,
        score: m.score
      });
    }

    // 1) Açar sözə uyğun gələnlər (ən azı 1 uyğunluğu olanlar) önə çıxsın
    // 2) Uyğunluq səviyyəsinə görə sıralansın
    // 3) Və bütün nəticələr öz qrupunda dəqiq TARİX (ən yenidən köhnəyə) üzrə düzülsün
    results.sort(function (a, b) {
      var aRelevant = a.matchedKeywords > 0 ? 1 : 0;
      var bRelevant = b.matchedKeywords > 0 ? 1 : 0;
      if (bRelevant !== aRelevant) return bRelevant - aRelevant;
      if (b.matchedKeywords !== a.matchedKeywords) return b.matchedKeywords - a.matchedKeywords;
      return (b.timestamp || 0) - (a.timestamp || 0);
    });

    if (results.length > limit) {
      results = results.slice(0, limit);
    }

    return json({
      query: q,
      searchedKeywords: keywords.slice(0, 3).map(function (k) {
        return k.stem;
      }),
