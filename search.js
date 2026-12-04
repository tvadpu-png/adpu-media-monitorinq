const INSTANCE_LIST = "https://searx.space/data/instances.json";
const UA = "ADPU-Media-Monitoring/0.2 (public-interest media search)";
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","access-control-allow-origin":"*"}})}
function clean(s){return String(s||"").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim()}
function norm(s){return String(s||"").toLocaleLowerCase("az").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^\p{L}\p{N}\s]/gu," ").replace(/\s+/g," ").trim()}
function makeQuery(q,mode){
 const words=q.split(/\s+/).filter(x=>x.length>2).slice(0,12);
 if(mode==="exact") return `"${q.slice(0,220).replace(/"/g,"")}"`;
 if(mode==="keywords") return words.join(" ");
 const phrase=q.slice(0,150).replace(/"/g,"");
 return `"${phrase}" ${words.slice(0,7).join(" ")}`.trim();
}
async function getInstances(){
 const r=await fetch(INSTANCE_LIST,{headers:{"user-agent":UA,"accept":"application/json"},signal:AbortSignal.timeout(5000)});
 if(!r.ok) throw new Error("Açıq axtarış serverlərinin siyahısı əlçatan deyil.");
 const data=await r.json();const obj=data.instances||{};
 return Object.entries(obj).filter(([url,v])=>{
  const u=String(url).startsWith("http")?url:`https://${url}`;
  return v&&v.network_type==="normal"&&(!v.http||v.http.status_code===200)&&u.startsWith("https://");
 }).map(([url,v])=>({url:String(url).startsWith("http")?url:`https://${url}`,timing:v.timing?.search?.median||999})).sort((a,b)=>a.timing-b.timing).slice(0,4);
}
async function queryInstance(instance,q){
 const u=new URL("/search",instance.url);u.searchParams.set("q",q);u.searchParams.set("format","json");u.searchParams.set("language","all");
 const r=await fetch(u.toString(),{headers:{"user-agent":UA,"accept":"application/json"},signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw new Error("Search endpoint status "+r.status);
 const data=await r.json();
 return (data.results||[]).map(x=>({title:clean(x.title),url:x.url,content:clean(x.content||x.snippet||""),engine:clean((x.engines||[]).join(", ")||x.engine||"SearXNG"),publishedDate:x.publishedDate||null})).filter(x=>x.url&&/^https?:\/\//i.test(x.url));
}
export async function onRequestPost({request}){
 try{
  const body=await request.json();const q=String(body.query||"").trim();const mode=["exact","keywords","mixed"].includes(body.mode)?body.mode:"mixed";
  const limit=Math.max(1,Math.min(30,Number(body.limit)||20));
  if(q.length<3)return json({error:"Axtarış üçün ən azı 3 simvol daxil et."},400);
  if(q.length>4000)return json({error:"Axtarış mətni çox uzundur. Qısaldaraq yenidən yoxla."},400);
  const instances=await getInstances();if(!instances.length)return json({error:"Hazırda əlçatan açıq axtarış instansiyası tapılmadı. Bir qədər sonra yenidən cəhd et."},503);
  const searchQuery=makeQuery(q,mode);
  const attempts=instances.slice(0,3).map(async instance=>({instance:instance.url,results:await queryInstance(instance,searchQuery)}));
  const settled=await Promise.allSettled(attempts);const merged=[];const seen=new Set();let sourcesUsed=0;
  for(const item of settled){if(item.status!=="fulfilled")continue;sourcesUsed++;for(const r of item.value.results){const key=r.url.replace(/\/$/,"").toLowerCase();if(!seen.has(key)){seen.add(key);merged.push(r)}}}
  if(!merged.length)return json({error:"Axtarış serverləri cavab verdi, lakin nəticə qaytarmadı. Başqa açar sözlərlə yoxla.",results:[],sourcesUsed});
  return json({results:merged.slice(0,limit),sourcesUsed,query:searchQuery});
 }catch(e){return json({error:e.name==="TimeoutError"?"Axtarış serverinin cavabı gecikdi. Yenidən cəhd et.":(e.message||"Naməlum axtarış xətası.")},502)}
}
export async function onRequestOptions(){return new Response(null,{status:204,headers:{"access-control-allow-origin":"*","access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"Content-Type"}})}
