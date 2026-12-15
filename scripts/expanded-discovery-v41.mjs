import fs from "node:fs";
import crypto from "node:crypto";
import ts from "typescript";
import * as cheerio from "cheerio";
const origin="https://dabbit.app",root=".recovery",base=JSON.parse(fs.readFileSync(root+"/report.json","utf8"));
const manifest=JSON.parse(fs.readFileSync("docs/V41_RUNTIME_JS.json","utf8"));
const known=new Set(base.resources.filter(r=>r.status===200&&/\.m?js$/.test(new URL(r.final_url).pathname)).map(r=>new URL(r.final_url).pathname));
const candidates=new Map(manifest.map(r=>[r.path,{source:"runtime",expected:r.digest}]));
const islandRows=[];
for(const r of base.resources.filter(r=>r.kind==="route"&&r.status===200&&r.local_raw_file&&r.content_type.includes("text/html"))){
 const $=cheerio.load(fs.readFileSync(root+"/raw/"+r.local_raw_file,"utf8"));
 $("astro-island").each((_,e)=>{const a=e.attribs;const row={route:new URL(r.final_url).pathname,component:a["component-url"]||null,renderer:a["renderer-url"]||null,client:a.client||null,export:a["component-export"]||null};islandRows.push(row);for(const ref of [row.component,row.renderer])if(ref){const u=new URL(ref,r.final_url);if(u.origin===origin&&/\.m?js$/.test(u.pathname)&&!u.search&&!candidates.has(u.pathname))candidates.set(u.pathname,{source:"astro-island"});}});
}
const rows=[],edges=[],done=new Set(known);
while([...candidates.keys()].some(k=>!done.has(k))&&rows.length<80){
 const path=[...candidates.keys()].find(k=>!done.has(k));done.add(path);const meta=candidates.get(path);const url=origin+path;
 try{const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(15000)});const row={path,...meta,status:r.status};rows.push(row);if(!r.ok)continue;const bytes=Buffer.from(await r.arrayBuffer());if(bytes.length>12*1024*1024){row.error="size limit";continue;}const digest=crypto.createHash("sha256").update(bytes).digest("hex");Object.assign(row,{bytes:bytes.length,digest,digestMatch:meta.expected?meta.expected===digest:null});
 const sf=ts.createSourceFile(path,bytes.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);let funcs=0,jsx=0;row.parseErrors=sf.parseDiagnostics.length;
 function walk(n){if(ts.isFunctionLike(n))funcs++;if(ts.isJsxElement(n)||ts.isJsxSelfClosingElement(n))jsx++;
 const ref=ts.isImportDeclaration(n)||ts.isExportDeclaration(n)?n.moduleSpecifier:ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword?n.arguments[0]:null;
 if(ref&&ts.isStringLiteralLike(ref)){const u=new URL(ref.text,url);if(u.origin===origin&&/\.m?js$/.test(u.pathname)&&!u.search){edges.push({from:path,to:u.pathname});if(!candidates.has(u.pathname))candidates.set(u.pathname,{source:"import"});}}
 ts.forEachChild(n,walk);}
 walk(sf);Object.assign(row,{functions:funcs,jsx});
 const map=await fetch(url+".map",{redirect:"manual",signal:AbortSignal.timeout(10000)});row.mapStatus=map.status;row.validMap=false;if(map.ok)try{const m=await map.json();row.validMap=m.version===3&&Array.isArray(m.sources)&&typeof m.mappings==="string";}catch{}
 }catch(e){rows.push({path,error:e.name});}
}
const result={baseline:known.size,newModules:rows,edges,islands:islandRows,remaining:[...candidates.keys()].filter(k=>!done.has(k))};
fs.writeFileSync(root+"/v41-expanded-modules.json",JSON.stringify(result,null,2));
console.log("V41_EXPANDED "+JSON.stringify({baseline:known.size,newVerified:rows.filter(x=>x.status===200&&x.parseErrors===0).length,matched:rows.filter(x=>x.digestMatch===true).length,mismatched:rows.filter(x=>x.digestMatch===false).length,edges:edges.length,islands:islandRows.length,remaining:result.remaining.length,validMaps:rows.filter(x=>x.validMap).length,modules:rows}));
