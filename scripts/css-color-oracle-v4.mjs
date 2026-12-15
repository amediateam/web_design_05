import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import ts from "typescript";
import {chromium} from "@playwright/test";
const response=await fetch("https://dabbit.app/_astro/shapes.m0J_HT41.js",{redirect:"error",signal:AbortSignal.timeout(15000)});
assert.equal(response.status,200);
const raw=Buffer.from(await response.arrayBuffer()),digest=crypto.createHash("sha256").update(raw).digest("hex");
assert.equal(digest,"ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7");
const ast=ts.createSourceFile("shapes.js",raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
let s="",c="";
for(const stmt of ast.statements)if(ts.isVariableStatement(stmt))for(const d of stmt.declarationList.declarations){
 if(ts.isIdentifier(d.name)&&d.name.text==="s"&&d.getStart()===84735)s=d.getText(ast);
 if(ts.isIdentifier(d.name)&&d.name.text==="c"&&d.getStart()===85000)c=d.getText(ast);
}
assert.ok(s&&c);
const source=fs.readFileSync("src/features/picker/engine/original-color.ts","utf8");
const localCode=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const browser=await chromium.launch();const results=[];
try{
 const context=await browser.newContext();await context.route("**/*",r=>r.abort());const page=await context.newPage();
 await page.setContent('<html><body></body></html>');
 const colors=["#000000","#ffffff","#f4a48c","#123456","#1234","red","transparent","rgba(22,44,66,0.5)","rgb(11 22 33)","hsl(120 80% 50%)","oklch(98.3% .0017 67.8)","oklch(19.2% .004 286.018)","color(display-p3 1 0 0)","currentColor","invalid-color","#ABCDEF"];
 const data=await page.evaluate(({original,localCode,colors})=>{
  const ref=new Function(original)(),local=new Function("const exports={};"+localCode+";return exports;")();
  const reader=local.createCssColorReader(document);
  const cases=colors.map(color=>({color,reference:ref.read(color),local:reader(color)}));
  const palettes=[];
  for(const [bg,fg] of [["#ffffff","#111111"],["#181818","#eeeeee"],["oklch(98.3% .0017 67.8)","oklch(12.1% .004 245.473)"]]){
   document.body.style.backgroundColor=bg;document.body.style.color=fg;
   palettes.push({bg,fg,reference:ref.palette(),local:local.readBodyPalette(document,reader)});
  }
  return {cases,palettes};
 },{original:"const "+s+";const "+c+";return {read:s,palette:c};",localCode,colors});
 for(const x of [...data.cases,...data.palettes])assert.deepEqual(x.local,x.reference);
 results.push(data);await context.close();
}finally{await browser.close();}
fs.mkdirSync(".recovery",{recursive:true});fs.writeFileSync(".recovery/v4-css-color-oracle.json",JSON.stringify({digest,results},null,2));
console.log("V4_CSS_ORACLE "+JSON.stringify({colorCases:results[0].cases.length,paletteCases:results[0].palettes.length,passed:results[0].cases.length+results[0].palettes.length}));
