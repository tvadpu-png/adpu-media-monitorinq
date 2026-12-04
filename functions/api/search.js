var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

var STOP_WORDS = {
  "ve": 1, "və": 1, "ile": 1, "ilə": 1, "bu": 1, "bir": 1, "da": 1, "de": 1, "də": 1,
  "ucun": 1, "üçün": 1, "gore": 1, "görə": 1, "haqqinda": 1, "haqqında": 1, "olan": 1,
  "ki": 1, "ya": 1, "hem": 1, "həm": 1, "en": 1, "ən": 1, "daha": 1, "cox": 1, "çox": 1,
  "az": 1, "her": 1, "hər": 1, "onu": 1, "onun": 1, "onlar": 1, "bunu": 1, "bunun": 1,
  "the": 1, "and": 1, "for": 1, "with": 1, "from": 1, "that": 1, "this": 1, "are": 1,
  "was": 1, "were": 1, "into": 1, "about": 1, "after": 1, "over": 1, "more": 1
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

function clean(s) {
  return String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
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

function extractKeywords(text, maxCount) {
  var rawWords = String(text || "").split(/\s+/);
  var scored = [];

  for (var i = 0; i < rawWords.length; i++) {
    var original = rawWords[i].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    var token = norm(original);
    if (!token || token.length < 3) continue;
    if (STOP_WORDS[token]) continue;

    var weight = token.length;
    if (/^[\p{Lu}]/u.test(original)) weight += 6;
    if (/\d/.test(token)) weight += 4;
    if (i < 12) weight += 2;

    scored.push({
      token: token,
      original: original,
      weight: weight,
      index: i
    });
  }

  scored.sort(function (a, b) {
    if (b.weight !== a.weight) return b.weight - a.weight;
    return a.index - b.index;
  });

  var picked = [];
  var used = {};
  for (var j = 0; j < scored.length; j++) {
    var item = scored[j];
    if (used[item.token]) continue;
    used[item.token] = 1;
    picked.push(item);
    if (picked.length >= (maxCount || 7)) break;
  }

  picked.sort(function (a, b) {
    return a.index - b.index;
  });

  var out = [];
  for (var k = 0; k < picked.length; k++) {
    out.push(picked[k].original);
  }
  return out;
}

function buildQueries(q, mode) {
  var trimmed = String(q || "").trim();
  var words = trimmed.split(/\s+/);
  var kw = extractKeywords(trimmed, 7);
  var kwShort = kw.slice(0, 4);

  if (mode === "exact") {
    var exactPart = trimmed.length > 180 ? kw.join(" ") : trimmed.split('"').join("");
    return ['"' + exactPart + '"', kw.join(" ")];
  }

  if (mode === "keywords") {
    return [kw.join(" "), kwShort.join(" ")];
  }

  // Qısa başlıq (<= 9 söz) və uzun mətn üçün uyğun sorğular
  if (words.length <= 9) {
    var qClean = trimmed.split('"').join("");
    return [
      qClean,
      kw.join(" ")
    ];
  }

  return [
    kw.join(" "),
    kwShort.join(" ")
  ];
}

function scoreResult(query, title, snippet) {
  var qTokens = norm(query).split(" ").filter(function (w) {
    return w.length > 2 && !STOP_WORDS[w];
  });
  if (!qTokens.length) return 50;

  var tNorm = norm(title);
  var sNorm = norm(snippet);
  var combined = tNorm + " " + sNorm;

  var titleHits = 0;
  var snippetHits = 0;

  for (var i = 0; i < qTokens.length; i++) {
    var tok = qTokens[i];
    var inTitle = tNorm.indexOf(tok) !== -1;
    var inSnippet = sNorm.indexOf(tok) !== -1;
    if (inTitle) titleHits++;
    if (inSnippet) snippetHits++;
  }

  var titleRatio = titleHits / qTokens.length;
  var snippetRatio = snippetHits / qTokens.length;
  var rawScore = (titleRatio * 0.65 + snippetRatio * 0.35) * 100;

  // Əgər başlığın böyük hissəsi uyğun gəlirsə, balı artır
  if (titleRatio >= 0.6) rawScore += 10;

  return Math.max(15, Math.min(99, Math.round(rawScore)));
}

async function searchDuckDuckGo(query) {
  if (!query || !query.trim()) return [];
  var url = "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query.trim());
  var r = await fetch(url, {
    headers: {
      "user-agent": UA,
      "accept": "text/html,application/xhtml+xml"
    },
    signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) {
    throw new Error("DuckDuckGo cavab vermedi (" + r.status + ")");
  }
  var html = await r.text();

  var results = [];
  var blockRegex = /<div class="result results_links[\s\S]*?<\/div>\s*<\/div>/g;
  var blocks = html.match(blockRegex) || [];

  for (var i = 0; i < blocks.length; i++) {
    var b = blocks[i];
    var linkMatch = b.match(/class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    var snipMatch =
      b.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/) ||
      b.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/div>/);
    if (!linkMatch) continue;

    var href = linkMatch[1];
    var uddg = href.match(/[?&]uddg=([^&]+)/);
    if (uddg) href = decodeURIComponent(uddg[1]);
    if (href.indexOf("http") !== 0) continue;

    var title = clean(linkMatch[2]);
    var snippet = clean(snipMatch ? snipMatch[1] : "");
    results.push({
      url: href,
      title: title,
      snippet: snippet,
      engine: "DuckDuckGo"
    });
  }
  return results;
}

export async function onRequest(context) {
  try {
    var reqUrl = new URL(context.request.url);
    var q = (reqUrl.searchParams.get("q") || "").trim();
    var mode = reqUrl.searchParams.get("mode") || "mixed";
    var limit = Number(reqUrl.searchParams.get("limit") || 30);

    if (context.request.method === "POST") {
      var body = await context.request.json().catch(function () {
        return {};
      });
      q = String(body.q || body.query || q).trim();
      mode = body.mode || mode;
      limit = Number(body.limit || limit);
    }

    if (!q) {
      return json({ error: "Axtaris metni bosdur." }, 400);
    }

    var queries = buildQueries(q, mode);
    var raw = [];

    for (var qi = 0; qi < queries.length; qi++) {
      var part = await searchDuckDuckGo(queries[qi]);
      for (var pi = 0; pi < part.length; pi++) {
        raw.push(part[pi]);
      }
      if (raw.length >= limit) break;
    }

    var seen = {};
    var results = [];
    for (var i = 0; i < raw.length; i++) {
      var item = raw[i];
      if (!item.url || seen[item.url]) continue;
      seen[item.url] = 1;

      var title = item.title || item.url;
      var snippet = item.snippet || "";
      results.push({
        title: title,
        url: item.url,
        snippet: snippet,
        content: snippet,
        engine: item.engine,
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
      builtQuery: queries[0] || q,
      queriesUsed: queries,
      checkedInstances: 1,
      results: results
    });
  } catch (err) {
    return json(
      { error: (err && err.message) || "Axtaris zamani xeta bas verdi.", results: [] },
      500
    );
  }
}
