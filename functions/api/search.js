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

var HTML_SEARCH_SOURCES = [
  { name: "Ain.az", base: "https://ain.az", url: "https://ain.az/az/search/?q=ADPU", allowExternal: true },
  { name: "ADPU.edu.az", base: "https://adpu.edu.az", url: "https://adpu.edu.az/", allowExternal: false },
  { name: "Azertag.az", base: "https://azertag.az", url: "https://azertag.az/axtaris?query=ADPU", allowExternal: false },
  { name: "Muallim.edu.az", base: "https://muallim.edu.az", url: "https://muallim.edu.az/axtaris?query=ADPU", allowExternal: false },
  { name: "Muallim.edu.az (Search)", base: "https://muallim.edu.az", url: "https://muallim.edu.az/search?q=ADPU", allowExternal: false },
  { name: "Xalqqazeti.az", base: "https://xalqqazeti.az", url: "https://xalqqazeti.az/az/search?q=ADPU", allowExternal: false },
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
  "universitetinde": 1, "universitetine": 1
};

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      "content-type": "application
