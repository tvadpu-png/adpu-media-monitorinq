const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}

function clean(s) {
  return String(s || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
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
  const words = q.split(/\s+/).filter((x) => x.length > 2).slice(0, 12);
  if (mode === "exact") return '"' + stripQuotes(q.slice(0, 220)) + '"';
  if (mode === "keywords") return words.join(" ");
  const phrase = stripQuotes(q.slice(0, 150));
  return ('"' + phrase + '" ' + words.slice(0, 7).join(" ")).trim();
}

function scoreResult(query, title, snippet) {
  const qTokens = norm(query).split(" ").filter((w) => w.length > 2);
  if (!qTokens.length) return 50;
  const hay = norm(${title} ${snippet});
  let matched = 0;
  for (const t of qTokens) {
    if (hay.includes(t)) matched++;
  }
  return Math.max(15, Math.round((matched / qTokens.length) * 100));
}

async function searchDuckDuckGo(query) {
  const url = https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)};
  const r = await fetch(url, {
    headers: {
      "user-agent": UA,
      "accept": "text/html,application/xhtml+xml"
    },
    signal: AbortSignal.timeout(8000)
  });
  if (!r.ok) throw new Error("DuckDuckGo cavab vermədi");
  const html = await r.text();

  const results = [];
  const blockRegex = /<div class="result results_links[\s\S]?<\/div>\s<\/div>/g;
  const blocks = html.match(blockRegex) || [];

  for (const b of blocks) {
    const linkMatch = b.match(/class="result__a"[^>]href="([^"]+)"[^>]>([\s\S]*?)<\/a>/);
    const snipMatch = b.match(/class="result_snippet"[^>]>([\s\S]?)<\/a>/) || b.match(/class="result_snippet"[^>]>([\s\S]?)<\/div>/);
    if (!linkMatch) continue;

    let href = linkMatch[1];
    const uddg = href.match(/[?&]uddg=([^&]+)/);
    if (uddg) href = decodeURIComponent(uddg[1]);
    if (!href.startsWith("http")) continue;

    const title = clean(linkMatch[2]);
    const snippet = clean(snipMatch ? snipMatch[1] : "");
    results.push({ url: href, title, snippet, engine: "DuckDuckGo" });
  }
  return results;
}

export async function onRequest(context) {
  try {
    const reqUrl = new URL(context.request.url);
    let q = (reqUrl.searchParams.get("q") || "").trim();
    let mode = reqUrl.searchParams.get("mode") || "mixed";
    let limit = Number(reqUrl.searchParams.get("limit") || 30);

    if (context.request.method === "POST") {
      const body = await context.request.json().catch(() => ({}));
      q = String(body.q || body.query || q).trim();
      mode = body.mode || mode;
      limit = Number(body.limit || limit);
    }

    if (!q) return json({ error: "Axtarış mətni boşdur." }, 400);

    const builtQuery = makeQuery(q, mode);
    let raw = await searchDuckDuckGo(builtQuery);

    if (!raw.length && mode !== "keywords") {
      raw = await searchDuckDuckGo(makeQuery(q, "keywords"));
    }

    const seen = new Set();
    const results = [];
    for (const item of raw) {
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
      builtQuery,
      checkedInstances: 1,
      results
    });
  } catch (err) {
    return json({ error: err.message || "Axtarış zamanı xəta baş verdi.", results: [] }, 500);
  }
}
