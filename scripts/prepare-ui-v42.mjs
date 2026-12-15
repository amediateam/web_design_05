import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import * as cheerio from "cheerio";
import postcss from "postcss";
import ts from "typescript";
const root=".recovery",output=root+"/ui-v42",pub="public/recovered-v42",origin="https://dabbit.app";
const report=JSON.parse(fs.readFileSync(root+"/report.json","utf8"));
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const raw=r=>{const b=fs.readFileSync(root+"/raw/"+r.local_raw_file);if(hash(b)!==r.sha256)throw Error("source drift");return b;};
fs.mkdirSync(output,{recursive:true});fs.mkdirSync(pub,{recursive:true});
const tags=new Set("div span main header footer nav section article aside p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd a button details summary strong b em i small code pre kbd samp blockquote hr br img picture source figure figcaption table thead tbody tfoot tr th td caption time label input select option canvas svg g path rect circle ellipse line polyline polygon defs clipPath clippath mask linearGradient lineargradient radialGradient radialgradient stop title desc use symbol text tspan".split(" "));
const drop=new Set(["script","style","iframe","object","embed","link","meta","noscript","template","form","video","audio"]);
const svgNames={clippath:"clipPath",lineargradient:"linearGradient",radialgradient:"radialGradient"};
const common=new Set("class id role title alt width height loading decoding colspan rowspan scope datetime open hidden tabindex type value name disabled checked selected for aria-label aria-labelledby aria-describedby aria-hidden aria-expanded aria-controls aria-current aria-live aria-haspopup aria-pressed aria-disabled viewbox d fill stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset fill-rule clip-rule fill-opacity stroke-opacity opacity transform x y x1 x2 y1 y2 cx cy r rx ry points offset stop-color stop-opacity gradientunits gradienttransform spreadmethod preserveaspectratio clip-path mask xmlns font-size text-anchor dominant-baseline vector-effect".split(" "));
const safePath=/^\/(?:docs(?:\/[a-z0-9-]+)?|changelog|privacy|terms|refunds|support|renew)?\/?$/;
const assetRows=new Map(),assetTasks=new Map();
function localAsset(ref,base){
 try{const u=new URL(ref,base);if(u.origin!==origin||u.search||!/\.(?:png|jpe?g|webp|avif|gif|svg)$/i.test(u.pathname))return null;
 const name=hash(u.pathname).slice(0,20)+path.extname(u.pathname).toLowerCase(),dest="/recovered-v42/"+name;
 if(!assetTasks.has(u.pathname))assetTasks.set(u.pathname,{url:u.href,name,dest});return dest;}catch{return null;}
}
function link(ref,base){
 if(ref.startsWith("#")&&/^#[\w-]+$/.test(ref))return ref;
 try{const u=new URL(ref,base);if(u.origin===origin&&!u.search&&safePath.test(u.pathname))return u.pathname+(/^[#][\w-]+$/.test(u.hash)?u.hash:"");}catch{}
 return null;
}
function styleValue(value){
 const out={};for(const decl of value.split(";")){const i=decl.indexOf(":");if(i<1)continue;const k=decl.slice(0,i).trim(),v=decl.slice(i+1).trim();if(!/^(?:--[\w-]+|width|height|aspect-ratio|top|left|right|bottom|transform|opacity|color|background-color|grid-column|grid-row|padding|margin|font-size|line-height|display|position|border-radius|z-index)$/.test(k)||!v||v.length>180||/[<>{}]|url\s*\(|expression|@import|javascript:/i.test(v))continue;
 out[k]=v;}return out;
}
// Decode only Astro's ordinary JSON values and arrays, not arbitrary serialized types.
function decodeAstro(value,depth=0){
 if(depth>20)throw Error("prop depth");
 if(Array.isArray(value)){const [tag,payload]=value;if(value.length!==2)throw Error("unsupported tuple");if(tag===1&&Array.isArray(payload))return payload.map(x=>decodeAstro(x,depth+1));if(tag===0){if(payload===null||["string","number","boolean"].includes(typeof payload))return payload;if(payload&&typeof payload==="object"&&!Array.isArray(payload))return Object.fromEntries(Object.entries(payload).map(([k,v])=>[k,decodeAstro(v,depth+1)]));}throw Error("unsupported prop type");}
 if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,decodeAstro(v,depth+1)]));
 if(value===null||["string","number","boolean"].includes(typeof value))return value;throw Error("unsupported prop");
}
function islandData(attrs,base){
 const filename=(attrs["component-url"]||"").split("/").pop()||"",name=filename.split(".")[0];const island={name,client:attrs.client||null,props:null};
 if(!["DocsSelect","BuyGroup","PriceMark"].includes(name))return island;
 try{
 const decoded=decodeAstro(JSON.parse(attrs.props||"{}"));
 if(name==="DocsSelect"){
  if(!Array.isArray(decoded.groups))throw Error("groups");const groups=decoded.groups.map(g=>({section:String(g.section).slice(0,100),pages:(Array.isArray(g.pages)?g.pages:[]).flatMap(p=>{const href=typeof p.href==="string"?link(p.href,base):null;return href&&href.startsWith("/docs/")&&typeof p.title==="string"?[{href,title:p.title.slice(0,200)}]:[]})})).filter(g=>g.pages.length);
  const current=link(String(decoded.current),base);if(!current||!groups.some(g=>g.pages.some(p=>p.href===current)))throw Error("current route");
  island.props={groups,current};
 }else{
  if(!Array.isArray(decoded.tiers))throw Error("tiers");const tiers=decoded.tiers.filter(t=>Number.isInteger(t.macs)&&t.macs>0&&t.macs<1000&&Number.isFinite(t.price)&&t.price>=0).map(t=>({macs:t.macs,price:t.price}));
  if(!tiers.length||!tiers.some(t=>t.macs===decoded.initial))throw Error("initial tier");
  island.props={tiers,initial:decoded.initial};
 }
 }catch(e){island.error=e.message;}
 return island;
}

function convert(n,base,metrics){
 if(n.type==="text")return n.data;
 if(n.type!=="tag"&&n.type!=="script"&&n.type!=="style")return null;
 const tag=n.name;if(drop.has(tag))return null;
 if(tag==="astro-island"||tag==="astro-slot"||tag==="astro-static-slot"){metrics.islands+=Number(tag==="astro-island");return {tag:tag==="astro-island"?"island":"fragment",attrs:{},...(tag==="astro-island"?{island:islandData(n.attribs||{},base)}:{}),children:(n.children||[]).map(c=>convert(c,base,metrics)).filter(c=>c!==null)};}
 if(!tags.has(tag))return {tag:"fragment",attrs:{},children:(n.children||[]).map(c=>convert(c,base,metrics)).filter(c=>c!==null)};
 const attrs={};
 for(const [rawKey,v] of Object.entries(n.attribs||{})){const k=rawKey.toLowerCase();if(v.length>24000||/^on/i.test(k))continue;
 if(k==="href"||k==="xlink:href"){const val=tag==="use"?(/^#[\w:.-]+$/.test(v)?v:null):tag==="a"?link(v,base):null;if(val)attrs.href=val;else if(tag==="a")attrs["aria-disabled"]="true";continue;}
 if(k==="src"&&tag==="img"){const val=localAsset(v,base);if(val)attrs.src=val;continue;}
 if(k==="srcset"&&(tag==="img"||tag==="source")){const list=v.split(",").map(x=>{const [ref,descriptor]=x.trim().split(/\s+/);const val=localAsset(ref,base);return val?val+(descriptor&&/^\d+(?:\.\d+)?[wx]$/.test(descriptor)?" "+descriptor:""):"";}).filter(Boolean);if(list.length)attrs.srcset=list.join(", ");continue;}
 if(k==="style"){attrs.style=styleValue(v);continue;}
 if(common.has(k)||/^data-[a-z0-9-]+$/.test(k)&&v.length<300){attrs[rawKey]=v;}
 }
 if(tag==="button"||tag==="input"||tag==="select"){attrs.disabled="";if(tag==="button"&&("data-theme-toggle" in attrs)){delete attrs.disabled;attrs.type="button";}}
 if(tag==="img"&&!attrs.src)return null;
 metrics.nodes++;if(tag==="svg")metrics.svg++;if(tag==="details")metrics.details++;
 return {tag:svgNames[tag]||tag,attrs,children:(n.children||[]).map(c=>convert(c,base,metrics)).filter(c=>c!==null)};
}
const seen=new Set(),pages={},counts=[];
for(const r of report.resources.filter(r=>r.kind==="route"&&r.status===200&&r.local_raw_file&&r.content_type.includes("text/html"))){
 const route=new URL(r.final_url).pathname;if(seen.has(route))continue;seen.add(route);
 const $=cheerio.load(raw(r).toString("utf8")),body=$("body").get(0);if(!body)continue;
 const metrics={nodes:0,svg:0,details:0,islands:0};
 const tree=(body.children||[]).map(n=>convert(n,r.final_url,metrics)).filter(n=>n!==null);
 const headings=$("main h1, main h2, main h3").map((_,n)=>({tag:n.name,length:$(n).text().trim().length})).get();
 const bodyAttrs={};for(const k of ["class","id"])if(body.attribs[k])bodyAttrs[k]=body.attribs[k];
 pages[route]={route,sha256:r.sha256,tree,bodyAttrs,metrics};counts.push({route,...metrics,headings,sourceNodes:$("*").length,sections:$("main section").length});
}
const cssFiles=report.resources.filter(r=>r.status===200&&r.local_raw_file&&new URL(r.final_url).pathname.endsWith(".css")&&!r.content_type.includes("text/html"));
const css=[];
for(const r of cssFiles){
 const ast=postcss.parse(raw(r).toString("utf8"));ast.walkAtRules("import",a=>a.remove());
 ast.walkDecls(d=>{if(/expression\s*\(|javascript:/i.test(d.value)){d.remove();return;}d.value=d.value.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/gi,(_m,_q,v)=>{const a=localAsset(v,r.final_url);return a?'url("'+a+'")':"url(about:blank)";});});
 css.push(ast.toString());
}
fs.writeFileSync(pub+"/design.css",css.join("\n"));
for(const task of assetTasks.values()){
 try{const res=await fetch(task.url,{redirect:"error",signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error("HTTP "+res.status);
 const b=Buffer.from(await res.arrayBuffer());if(b.length>8*1024*1024)throw Error("size limit");
 // SVG images loaded as image resources only; reject executable/external-reference constructs.
 const type=res.headers.get("content-type")||"";if(!type.startsWith("image/"))throw Error("not image");
 if(task.name.endsWith(".svg")&&/<(?:script|foreignObject|iframe)|\bon\w+\s*=|(?:href|src)\s*=\s*["'](?:https?:|\/\/|javascript:)/i.test(b.toString("utf8")))throw Error("unsafe svg");
 fs.writeFileSync(pub+"/"+task.name,b);assetRows.set(task.dest,{url:task.url,bytes:b.length,digest:hash(b),status:"PASS"});
 }catch(e){assetRows.set(task.dest,{url:task.url,status:"HOLD",reason:e.message});}
}
// Palette names and levels are source constants, not a generated approximation.
const shapeRow=report.resources.find(r=>r.status===200&&r.final_url?.endsWith("/shapes.m0J_HT41.js"));
let shapePalette=null;
if(shapeRow&&shapeRow.sha256==="ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7"){
 const sf=ts.createSourceFile("shapes.js",raw(shapeRow).toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const arrays={},diagnostics=[];
 function literals(n){
  if(ts.isArrayLiteralExpression(n))return n.elements.map(x=>ts.isStringLiteralLike(x)?x.text:ts.isNumericLiteral(x)?x.text:null);
  if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&n.expression.name.text==="split"&&ts.isStringLiteralLike(n.expression.expression)&&n.arguments.length===1&&ts.isStringLiteralLike(n.arguments[0]))return n.expression.expression.text.split(n.arguments[0].text);
  return null;
 }
 function walk(n){
  if(ts.isVariableDeclaration(n)&&n.getStart(sf)>83730&&n.getStart(sf)<85227&&ts.isIdentifier(n.name)&&["l","u"].includes(n.name.text)&&n.initializer){
   diagnostics.push({name:n.name.text,offset:n.getStart(sf),source:n.initializer.getText(sf).slice(0,240)});
   const values=literals(n.initializer);if(values?.length&&values.every(x=>x!==null&&/^[a-z0-9-]*$/i.test(x)))arrays[n.name.text]=values;
  }
  ts.forEachChild(n,walk);
 }
 walk(sf);console.log("V42_PALETTE_AST "+JSON.stringify({diagnostics,near:sf.text.slice(85150,85227)}));
 if(JSON.stringify(arrays.l)===JSON.stringify(["lavender","mint","sky","coral","yellow"])&&JSON.stringify(arrays.u)===JSON.stringify(["-light","","-dark"]))shapePalette={families:arrays.l,levels:arrays.u};
}
if(pages["/"])pages["/"].shapePalette=shapePalette;
console.log("V42_SHAPE_PALETTE "+JSON.stringify(shapePalette));

function clean(n){if(typeof n==="string")return n;if(n.tag==="img"&&assetRows.get(n.attrs.src)?.status!=="PASS")return null;if(n.attrs.srcset){const parts=n.attrs.srcset.split(", ").filter(p=>assetRows.get(p.split(" ")[0])?.status==="PASS");if(parts.length)n.attrs.srcset=parts.join(", ");else delete n.attrs.srcset;}n.children=n.children.map(clean).filter(x=>x!==null);return n;}
for(const p of Object.values(pages)){p.tree=p.tree.map(clean).filter(x=>x!==null);fs.writeFileSync(output+"/"+(p.route==="/"?"index":p.route.slice(1).replaceAll("/","__"))+".json",JSON.stringify(p));}
const islandSummary=[];function inspect(n,route){if(typeof n==="string")return;if(n.island)islandSummary.push({route,name:n.island.name,client:n.island.client,validated:!!n.island.props,error:n.island.error||null});n.children.forEach(c=>inspect(c,route));}for(const p of Object.values(pages))p.tree.forEach(n=>inspect(n,p.route));
const result={islandSummary,routes:counts,assets:[...assetRows.values()],cssFiles:cssFiles.length,cssDigest:hash(css.join("\n")),scope:"local sanitized production DOM fixtures; no executable upstream JS, checkout or original component-state claims"};
fs.writeFileSync(root+"/v42-ui-evidence.json",JSON.stringify(result,null,2));
console.log("V42_ISLAND_PROPS "+JSON.stringify(islandSummary));
console.log("V42_UI "+JSON.stringify({routes:counts.length,nodes:counts.reduce((n,x)=>n+x.nodes,0),svg:counts.reduce((n,x)=>n+x.svg,0),islands:counts.reduce((n,x)=>n+x.islands,0),details:counts.reduce((n,x)=>n+x.details,0),assetsPass:result.assets.filter(x=>x.status==="PASS").length,assetsHold:result.assets.filter(x=>x.status==="HOLD").length,cssFiles:cssFiles.length,root:counts.find(x=>x.route==="/")}));
if(counts.length<21)throw Error("Incomplete route fixtures");
