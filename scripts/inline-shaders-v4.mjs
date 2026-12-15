import fs from "node:fs";
import crypto from "node:crypto";
import * as cheerio from "cheerio";
import ts from "typescript";
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const dir=".recovery",report=JSON.parse(fs.readFileSync(dir+"/report.json","utf8"));
const scripts=new Map(),refs=[],shaders=[],methods=[];
const calls=new Set(["getContext","shaderSource","compileShader","createProgram","attachShader","linkProgram","getUniformLocation","uniform1f","uniform2f","uniform3f","uniform4f","uniform1i","drawArrays","drawElements","viewport","texImage2D","bufferData"]);
for(const r of report.resources.filter(r=>r.kind==="route"&&r.status===200&&r.local_raw_file&&r.content_type.includes("text/html"))){
 const bytes=fs.readFileSync(dir+"/raw/"+r.local_raw_file);if(hash(bytes)!==r.sha256)throw Error("HTML digest drift");
 const $=cheerio.load(bytes.toString("utf8"));
 $("script:not([src])").each((index,el)=>{
  const type=$(el).attr("type")||"text/javascript",source=$(el).text(),digest=hash(source);
  if(!source.trim())return;
  refs.push({route:new URL(r.final_url).pathname,index,type,digest,bytes:Buffer.byteLength(source)});
  if(scripts.has(digest))return;
  const row={digest,type,bytes:Buffer.byteLength(source),parseErrors:null,shaderCandidates:0,gpuCalls:0};
  scripts.set(digest,row);
  if(!["text/javascript","application/javascript","module"].includes(type))return;
  const ast=ts.createSourceFile("inline.js",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);row.parseErrors=ast.parseDiagnostics.length;
  function walk(n){
   if(ts.isStringLiteralLike(n)||ts.isTemplateExpression(n)){
    const s=ts.isTemplateExpression(n)?n.getText(ast):n.text;
    if(s&&s.length>80&&/(gl_Position|gl_FragColor|#version 300 es|precision (?:highp|mediump) float|uniform (?:float|vec[234]|sampler2D))/.test(s)){
     shaders.push({script:digest,offset:n.getStart(),length:s.length,digest:hash(s),uniforms:[...s.matchAll(/uniform\s+(\w+)\s+(\w+)/g)].map(m=>({type:m[1],name:m[2]}))});row.shaderCandidates++;
    }
   }
   if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&calls.has(n.expression.name.text)){methods.push({script:digest,offset:n.getStart(),method:n.expression.name.text});row.gpuCalls++;}
   ts.forEachChild(n,walk);
  }
  walk(ast);
 });
}
const summary={references:refs.length,uniqueScripts:scripts.size,executable:[...scripts.values()].filter(s=>s.parseErrors!==null).length,parseErrors:[...scripts.values()].reduce((n,s)=>n+(s.parseErrors||0),0),shaderCandidates:shaders.length,gpuCalls:methods.length};
fs.writeFileSync(dir+"/v4-inline-shaders.json",JSON.stringify({summary,scripts:[...scripts.values()],refs,shaders,methods},null,2));
console.log("V4_INLINE "+JSON.stringify(summary));
console.log("V4_INLINE_SHADER_META "+JSON.stringify(shaders));
