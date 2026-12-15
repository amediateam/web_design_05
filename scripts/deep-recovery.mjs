import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import ts from "typescript";
import postcss from "postcss";
import * as cheerio from "cheerio";
const dir=".recovery", report=JSON.parse(fs.readFileSync(dir+"/report.json","utf8"));
const raw=r=>fs.readFileSync(path.join(dir,"raw",r.local_raw_file));
const hash=v=>crypto.createHash("sha256").update(v).digest("hex");
const verified=report.resources.filter(r=>r.status===200&&r.local_raw_file);
for(const r of verified)if(hash(raw(r))!==r.sha256)throw Error("raw digest mismatch "+r.url);
const js=verified.filter(r=>/\.m?js$/.test(new URL(r.final_url).pathname)&&!r.content_type.includes("text/html"));
const root=path.resolve(dir,"ast-input");fs.mkdirSync(root,{recursive:true});
const files=new Map();
for(const r of js){const f=path.join(root,path.basename(new URL(r.final_url).pathname));fs.writeFileSync(f,raw(r));files.set(f,r);}
const program=ts.createProgram([...files.keys()],{allowJs:true,noLib:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,types:[]});
const checker=program.getTypeChecker();
const functions=[],calls=[],imports=[],bindings=[],events=[],state=[],moduleRows=[],semantic=[];
const literal=n=>n&&ts.isStringLiteralLike(n)?n.text:null;
const filename=f=>path.basename(f);
function location(n){return {file:filename(n.getSourceFile().fileName),offset:n.getStart(),end:n.end}}
function target(n){try{let s=checker.getSymbolAtLocation(n);if(s&&(s.flags&ts.SymbolFlags.Alias))s=checker.getAliasedSymbol(s);return (s?.declarations||[]).filter(d=>files.has(d.getSourceFile().fileName)).map(location)}catch{return []}}
const safeIdent=s=>typeof s==="string"&&/^[a-zA-Z_$][a-zA-Z0-9_$:-]{0,100}$/.test(s);
const safeSelector=s=>typeof s==="string"&&s.length<180&&/^[\w\s.#:[\]="'(),>*+~\-^$|]+$/.test(s);
const small=/^(?:ThemeToggle|Faq|HeroScene|Hero\.|PadScene|Pricing|Closing|SaleBar|pick\.)/;
for(const [f,r] of files){
 const sf=program.getSourceFile(f),file=filename(f);let current=null, nfn=0,ncall=0, nbind=0;
 const facts=[];
 function visit(n){
  let prev=current;
  if(ts.isFunctionLike(n)){current=file+":"+n.getStart();nfn++;functions.push({id:current,parent:prev,...location(n),kind:ts.SyntaxKind[n.kind],name:n.name&&ts.isIdentifier(n.name)?n.name.text:null,parameters:n.parameters?.length||0});}
  if(ts.isVariableDeclaration(n)||ts.isParameter(n)){if(ts.isIdentifier(n.name)){nbind++;bindings.push({scope:current,...location(n),name:n.name.text,kind:ts.SyntaxKind[n.kind],initializer:n.initializer?ts.SyntaxKind[n.initializer.kind]:null});}}
  if(ts.isImportDeclaration(n)||ts.isExportDeclaration(n)){const ref=literal(n.moduleSpecifier);if(ref&&ref.startsWith(".")){const dest=path.resolve(path.dirname(f),ref);imports.push({file,ref,target:filename(dest),resolved:files.has(dest),offset:n.getStart()});}}
  if(ts.isBinaryExpression(n)&&n.operatorToken.kind>=ts.SyntaxKind.FirstAssignment&&n.operatorToken.kind<=ts.SyntaxKind.LastAssignment){state.push({scope:current,...location(n),kind:"assignment",lhsKind:ts.SyntaxKind[n.left.kind],targets:target(ts.isPropertyAccessExpression(n.left)?n.left.name:n.left)});}
  if(ts.isCallExpression(n)||ts.isNewExpression(n)){
   ncall++;const e=n.expression, name=ts.isIdentifier(e)?e.text:ts.isPropertyAccessExpression(e)?e.name.text:ts.SyntaxKind[e.kind],a=n.arguments||[],arg=literal(a[0]);
   const dest=target(ts.isPropertyAccessExpression(e)?e.name:e);
   calls.push({scope:current,...location(n),name,targets:dest,kind:ts.SyntaxKind[n.kind]});
   if(["addEventListener","removeEventListener","dispatchEvent"].includes(name)){events.push({scope:current,...location(n),operation:name,event:safeIdent(arg)?arg:null,argumentKind:a[0]?ts.SyntaxKind[a[0].kind]:null});}
   if(["getItem","setItem","removeItem","matchMedia","setAttribute","removeAttribute","toggleAttribute","toggle","add","remove","contains"].includes(name)){state.push({scope:current,...location(n),kind:name,key:safeIdent(arg)?arg:null});}
   if(small.test(file)&&["querySelector","querySelectorAll","getElementById","closest","addEventListener","setAttribute","getAttribute","removeAttribute","setItem","getItem","matchMedia","toggle","add","remove","contains","dispatchEvent","observe","disconnect","to","fromTo","set","getProperty","getComputedStyle"].includes(name)){
    const args=a.map(x=>{const v=literal(x);if(v!==null)return safeSelector(v)?v:"[literal omitted]";if(ts.isNumericLiteral(x))return Number(x.text);if(ts.isObjectLiteralExpression(x))return Object.fromEntries(x.properties.filter(p=>ts.isPropertyAssignment(p)&&p.name&&safeIdent(p.name.getText(sf))&&(ts.isNumericLiteral(p.initializer)||ts.isStringLiteral(p.initializer)&&safeSelector(p.initializer.text)||p.initializer.kind===ts.SyntaxKind.TrueKeyword||p.initializer.kind===ts.SyntaxKind.FalseKeyword)).map(p=>[p.name.getText(sf),p.initializer.getText(sf)]));return ts.SyntaxKind[x.kind]});
    facts.push({name,args,offset:n.getStart()});
   }
  }
  if(small.test(file)&&ts.isNewExpression(n)&&ts.isIdentifier(n.expression)&&n.expression.text==="CustomEvent"){facts.push({name:"CustomEvent",args:[literal(n.arguments?.[0])],offset:n.getStart()});}
  ts.forEachChild(n,visit);current=prev;
 }
 visit(sf);moduleRows.push({file,url:r.final_url,sha256:r.sha256,functions:nfn,calls:ncall,bindings:nbind,parseErrors:sf.parseDiagnostics.length});
 if(facts.length)semantic.push({file,facts});
}
const routes=[],nodes=[],assetEdges=[],svg=[],cssRules=[],cssDecls=[],cssAssets=[],cssFiles=[],mediaExtensions=/\.(?:png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp[34]|m4a|aac|ogg|wav|webm|mov|pdf)$/i;
function asset(ref,base,source,kind){
 if(!ref||ref.startsWith("#"))return;
 if(ref.startsWith("data:")){assetEdges.push({source,kind,inline:true,sha256:hash(ref),bytes:Buffer.byteLength(ref),mediaType:ref.slice(5,ref.indexOf(";")>=0?ref.indexOf(";"):ref.indexOf(",")).slice(0,70)});return;}
 try{const u=new URL(ref,base);if(!["http:","https:"].includes(u.protocol))return;u.hash="";const same=u.origin===report.origin;const ext=mediaExtensions.test(u.pathname);if(ext||kind==="image"||kind==="audio"||kind==="video"||kind==="font"||kind==="poster")assetEdges.push({source,kind,url:u.origin+u.pathname,sameOrigin:same,queryOmitted:!!u.search,fetchCandidate:same&&!u.search&&ext});}catch{}
}
const uniqueRoutes=new Set();
for(const r of verified.filter(r=>r.kind==="route"&&r.content_type.includes("text/html"))){
 const route=new URL(r.final_url).pathname;if(uniqueRoutes.has(route))continue;uniqueRoutes.add(route);
 const $=cheerio.load(raw(r).toString("utf8"));const ix=new Map();let count=0;
 $("*").each((_,el)=>{const i=++count;ix.set(el,i);const attrs=el.attribs||{},tag=el.name;
 const node={route,i,parent:ix.get(el.parent)||null,tag,id:attrs.id||null,classes:(attrs.class||"").split(/\s+/).filter(Boolean),dataKeys:Object.keys(attrs).filter(k=>k.startsWith("data-")),ariaKeys:Object.keys(attrs).filter(k=>k.startsWith("aria-")),role:attrs.role||null};
 nodes.push(node);
 if(tag==="svg")svg.push({route,i,viewBox:attrs.viewBox||attrs.viewbox||null,paths:$(el).find("path").length,shapes:$(el).find("circle,rect,polygon,line,ellipse,polyline").length,digest:hash($.html(el))});
 for(const k of ["src","poster","href","xlink:href"]){if(attrs[k])asset(attrs[k],r.final_url,route+":"+i,k==="poster"?"poster":tag==="img"?"image":tag==="audio"?"audio":tag==="video"?"video":"dom-"+k);}
 if(attrs.srcset&&!attrs.srcset.startsWith("data:"))for(const part of attrs.srcset.split(","))asset(part.trim().split(/\s+/)[0],r.final_url,route+":"+i,"image");
 if(attrs.style)for(const m of attrs.style.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g))asset(m[1],r.final_url,route+":"+i,"style-url");
 });
 const landmarks=$("main,header,footer,nav,section,article,aside").map((_,el)=>({tag:el.name,id:el.attribs.id||null,classes:(el.attribs.class||"").split(/\s+/).filter(Boolean)})).get();
 routes.push({route,sha256:r.sha256,nodes:count,landmarks,inlineSvg:$("svg").length,images:$("img").length,forms:$("form").length,buttons:$("button").length,links:$("a[href]").length,scripts:$("script").length,inlineStyles:$("style").length,headings:$("h1,h2,h3").map((_,el)=>({tag:el.name,chars:$(el).text().trim().length})).get()});
}
function parseCss(text,source,base){
 let tree;try{tree=postcss.parse(text,{from:undefined})}catch(e){cssFiles.push({source,error:e.reason||"parse error"});return}
 let rules=0,decls=0;tree.walkRules(n=>{rules++;cssRules.push({source,selector:n.selector,atRule:n.parent?.type==="atrule"?n.parent.name:null,offset:n.source?.start?.offset});});
 tree.walkDecls(n=>{decls++;cssDecls.push({source,property:n.prop,custom:n.prop.startsWith("--"),valueHash:hash(n.value),important:!!n.important,offset:n.source?.start?.offset});for(const m of n.value.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g))asset(m[1],base,source+":"+n.prop,n.parent?.name==="font-face"?"font":"css-url");});
 tree.walkAtRules("import",n=>{const m=n.params.match(/^(?:url\(\s*)?['"]([^'"]+)['"]/);if(m)asset(m[1],base,source,"css-import");});
 cssFiles.push({source,rules,declarations:decls,digest:hash(text)});
}
for(const r of verified.filter(r=>new URL(r.final_url).pathname.endsWith(".css")&&!r.content_type.includes("text/html")))parseCss(raw(r).toString("utf8"),r.final_url,r.final_url);
for(const r of verified.filter(r=>r.kind==="route"&&r.content_type.includes("text/html"))){
 const $=cheerio.load(raw(r).toString("utf8"));$("style").each((i,el)=>parseCss($(el).text(),r.final_url+"#style-"+i,r.final_url));
}
for(const r of js){const sf=program.getSourceFile(path.join(root,path.basename(new URL(r.final_url).pathname)));function walk(n){const v=literal(n);if(v&&v.length<500&&!v.includes("\n")&&(mediaExtensions.test(v.split("?")[0])||v.startsWith("data:audio/")))asset(v,r.final_url,filename(sf.fileName)+":"+n.getStart(),"js-media");ts.forEachChild(n,walk)}walk(sf);}
const routeRequests=verified.filter(r=>r.kind==="route").map(r=>({request:r.url,final:r.final_url,sha256:r.sha256,bytes:r.bytes}));
for(const r of routeRequests)if(r.request!==r.final)console.log("V2_REDIRECT "+JSON.stringify(r));
const out={modules:moduleRows,functions,calls,imports,bindings,events,state,semantic,routes,routeRequests,nodes,svg,cssFiles,cssRules,cssDecls,assetEdges,limitations:["static DOM not hydrated DOM","symbol targets are candidate declarations, not execution proof","CSS values hashed, not source copied","only static literal asset references","asset bytes verified separately; no upstream source or artwork committed"]};
for(const [k,v] of Object.entries(out))fs.writeFileSync(dir+"/v2-"+k+".json",JSON.stringify(v,null,2));
const summary={modules:moduleRows.length,functions:functions.length,calls:calls.length,resolvedCallSites:calls.filter(x=>x.targets.length).length,bindings:bindings.length,imports:imports.length,resolvedImports:imports.filter(x=>x.resolved).length,events:events.length,state:state.length,routes:routes.length,domNodes:nodes.length,svg:svg.length,cssFiles:cssFiles.length,cssRules:cssRules.length,cssDeclarations:cssDecls.length,assetEdges:assetEdges.length,assetCandidates:new Set(assetEdges.filter(x=>x.fetchCandidate).map(x=>x.url)).size,inlineAssets:assetEdges.filter(x=>x.inline).length,parseErrors:moduleRows.reduce((n,x)=>n+x.parseErrors,0)};
fs.writeFileSync(dir+"/v2-summary.json",JSON.stringify(summary,null,2));
console.log("V2_SUMMARY "+JSON.stringify(summary));
for(const s of semantic)console.log("V2_SEMANTIC "+JSON.stringify(s));
for(const r of routes)console.log("V2_ROUTE "+JSON.stringify({route:r.route,nodes:r.nodes,svg:r.inlineSvg,images:r.images,forms:r.forms,buttons:r.buttons,landmarks:r.route==="/"?r.landmarks:undefined}));
if(!js.length||!routes.length||!cssRules.length)throw Error("Missing evidence");
