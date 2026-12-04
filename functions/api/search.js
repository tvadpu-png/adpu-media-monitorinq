var UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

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

function stripQuotes(s) {
  return String(s || "").split('"').join("");
}

function makeQuery(q, mode) {
  var words = q.split(/\s+/).filter(function (x) {
    return x.length > 2;
  }).slice(0, 12);

  if (mode === "exact") {
    return '"' + stripQuotes(q.slice(0, 220)) + '"';
  }
  if (mode === "keywords") {
    return words.join(" ");
  }
  var phrase = stripQuotes(q.slice(0, 150));
  return ('"' + phrase + '" ' + words.slice(0, 7).join(" ")).trim();
}

function scoreResult(query, title, snippet) {
  var qTokens = norm(query).split(" ").filter(function (w) {
    return w.length > 2;
  });
  if (!qTokens.length) return 50;

  var hay = norm(String(title || "") + " " + String(snippet || ""));
  var matched = 0;
  for (var i = 0; i < qTokens.length; i++) {
    if (hay.indexOf(qTokens[i]) !== -1) matched++;
  }
  return Math.max(15, Math.round((matched / qTokens.length) * 100));
}

async function searchDuckDuckGo(query) {
  var url = "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query);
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

    var builtQuery = makeQuery(q, mode);
    var raw = await searchDuckDuckGo(builtQuery);

    if (!raw.length && mode !== "keywords") {
      raw = await searchDuckDuckGo(makeQuery(q, "keywords"));
    }

    var seen = new Set();
    var results = [];
    for (var i = 0; i < raw.length; i++) {
      var item = raw[i];
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      results.push({
        title: item.title || item.url,
        url: item.url,
        snippet: item.snippet,
        content: item.snippet,
        engine: item.engine,
        score: scoreResult(q, item.title, item.snippet)
      });
      if (results.length >= limit) break;
    }

    return json({
      query: q,
      builtQuery: builtQuery,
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
