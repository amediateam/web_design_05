import fs from "node:fs";import crypto from "node:crypto";import ts from "typescript";import * as cheerio from "cheerio";
const dir=".recovery",input=dir+"/ast-input",report=JSON.parse(fs.readFileSync(dir+"/report.json","utf8"));
const result=[];
for(const prefix of ["Shapes","shapes.","PickerStill.","HeroMark.Y","Menu.","BuyGroup.","PriceMark.","DocsSelect.","digits.","BaseLayout.","Faq.","HeroScene.","PadScene.","Pricing.","Closing."]){
 const file=fs.readdirSync(input).find(x=>x.startsWith(prefix));if(!file)continue;const raw=fs.readFileSync(input+"/"+file),sf=ts.createSourceFile(file,raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),digest=crypto.createHash("sha256").update(raw).digest("hex");
 const records=[],exports=[],imports=[];
 for(const s of sf.statements){
 if(ts.isImportDeclaration(s))imports.push({ref:s.moduleSpecifier.getText(sf),bindings:s.importClause?.getText(sf)});
 if(ts.isExportDeclaration(s))exports.push(s.getText(sf));
 }
 function walk(n){
 const start=n.getStart(sf),size=n.getWidth(sf);
 if((ts.isFunctionDeclaration(n)||ts.isVariableDeclaration(n)||ts.isMethodDeclaration(n)||ts.isArrowFunction(n))&&size<1600){
 const code=n.getText(sf);
 const relevant=(prefix==="shapes."&&start>85227)||(prefix==="PickerStill."&&start>43000)||(prefix==="HeroMark.Y"&&/getImageData|putImageData|texImage2D|drawArrays|bufferData|uniform|\\.svg|precision highp|drawImage|requestAnimationFrame/.test(code))||(prefix==="BaseLayout."&&start>17500)||(/^(BuyGroup|PriceMark|DocsSelect|digits)/.test(prefix)&&size>30)||(prefix==="Menu."&&start>22000);
 if(relevant&&size>10)records.push({start,size,name:n.name?.getText(sf)||null,source:code});
 }
 if(ts.isNewExpression(n)&&prefix==="BaseLayout."&&start>17500)records.push({start,size,name:"constructor",source:n.getText(sf)});
 ts.forEachChild(n,walk);
 }
 walk(sf);
 if(/^(Faq|HeroScene|PadScene|Pricing|Closing)\./.test(prefix))records.push({start:0,size:sf.text.length,name:"module",source:sf.text});
 const unique=records.filter((x,i)=>records.findIndex(y=>y.start===x.start&&y.size===x.size)===i);
 result.push({file,digest,imports,exports,records:unique.map(({source,...x})=>({...x,digest:crypto.createHash("sha256").update(source).digest("hex")}))});
 console.log("V42_COMPONENT_CONTRACT "+JSON.stringify({file,digest,imports,exports,records:unique.slice(0,45)}));
}
const islands=[],waypoints=[];
for(const r of report.resources.filter(r=>r.status===200&&r.kind==="route"&&r.local_raw_file&&r.content_type.includes("text/html"))){
 const route=new URL(r.final_url).pathname,$=cheerio.load(fs.readFileSync(dir+"/raw/"+r.local_raw_file,"utf8"));
 $("astro-island").each((_,n)=>{const a=n.attribs,component=a["component-url"];let props=[];try{props=Object.keys(JSON.parse(a.props||"{}"));}catch{}islands.push({route,component,client:a.client,export:a["component-export"],propKeys:props,buttons:$(n).find("button").length,links:$(n).find("a[href]").length});});
 if(route==="/")$("[data-waypoint],[data-loupe],[data-loupe-bar],[data-scene-canvas],[data-pad-scene],[data-pricing-canvas],[data-closing-canvas]").each((_,n)=>waypoints.push({tag:n.name,attrs:Object.fromEntries(Object.entries(n.attribs).filter(([k])=>k==="class"||k.startsWith("data-")||k==="width"||k==="height"))}));
}
fs.writeFileSync(dir+"/v42-components.json",JSON.stringify({result,islands,waypoints},null,2));
console.log("V42_ISLANDS "+JSON.stringify(islands));console.log("V42_SCENES "+JSON.stringify(waypoints));
