import fs from "node:fs";
import ts from "typescript";
const dir=".recovery/ast-input";
for(const prefix of ["PickerStill.","Hero.","BaseLayout."]){
 const file=fs.readdirSync(dir).find(f=>f.startsWith(prefix));const sf=ts.createSourceFile(file,fs.readFileSync(dir+"/"+file,"utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const rows=[];
 function walk(n){
  if(prefix==="PickerStill."&&(ts.isVariableDeclaration(n)||ts.isFunctionDeclaration(n))&&n.name?.getText(sf)==="d"&&n.getStart(sf)>43000&&n.getWidth(sf)<400)rows.push({offset:n.getStart(sf),text:n.getText(sf)});
  if(prefix==="Hero."&&ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&["timeline","from","fromTo","set","to"].includes(n.expression.name.text))rows.push({offset:n.getStart(sf),method:n.expression.name.text,args:n.arguments.map(a=>a.getText(sf))});
  if(prefix==="Hero."&&ts.isVariableDeclaration(n)&&n.getWidth(sf)<200)rows.push({offset:n.getStart(sf),text:n.getText(sf)});
  if(prefix==="BaseLayout."&&ts.isNewExpression(n)&&n.getStart(sf)<4000)rows.push({offset:n.getStart(sf),expression:n.expression.getText(sf),args:n.arguments?.map(a=>a.getText(sf))});
  if(prefix==="BaseLayout."&&ts.isFunctionDeclaration(n)&&n.name?.text==="n"&&n.getStart(sf)<150)rows.push({offset:n.getStart(sf),text:n.getText(sf)});
  ts.forEachChild(n,walk);
 }walk(sf);console.log("V41_EXACT_OPTIONS "+JSON.stringify({file,rows}));
}
