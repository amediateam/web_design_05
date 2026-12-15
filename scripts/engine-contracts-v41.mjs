import fs from "node:fs";
import ts from "typescript";
import crypto from "node:crypto";
const dir=".recovery/ast-input",out=[];
const files=fs.readdirSync(dir).filter(f=>/^(loupe\.|PickerStill\.|shapes\.|BaseLayout\.|Hero\.|HeroScene\.|PadScene\.)/.test(f));
for(const file of files){const raw=fs.readFileSync(dir+"/"+file),sf=ts.createSourceFile(file,raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const records=[],exports=[],options=[];
function walk(n){
 if(ts.isFunctionDeclaration(n)&&n.name){const len=n.getWidth(sf);const text=n.getText(sf);if(len<=650&&/Math\.|getImageData|drawImage|pointer|\.x|\.y/.test(text))records.push({name:n.name.text,offset:n.getStart(),size:len,parameters:n.parameters.length,body:text});}
 if(ts.isVariableDeclaration(n)&&ts.isIdentifier(n.name)&&n.initializer&&(ts.isArrowFunction(n.initializer)||ts.isFunctionExpression(n.initializer))&&n.getWidth(sf)<=450&&/Math\.|getImageData|drawImage|pointer|\.x|\.y/.test(n.getText(sf)))records.push({name:n.name.text,offset:n.getStart(),size:n.getWidth(sf),body:n.getText(sf)});
 if(ts.isExportDeclaration(n)&&n.exportClause&&ts.isNamedExports(n.exportClause))for(const e of n.exportClause.elements)exports.push({name:e.name.text,local:e.propertyName?.text||e.name.text});
 if(ts.isObjectLiteralExpression(n)&&n.getWidth(sf)<=900&&/wheelMultiplier|touchMultiplier|duration:|gravity:|frictionAir:|restitution:|stagger:/.test(n.getText(sf)))options.push({offset:n.getStart(),keys:n.properties.map(p=>p.name?.getText(sf)),values:n.properties.filter(p=>ts.isPropertyAssignment(p)&&(ts.isNumericLiteral(p.initializer)||ts.isStringLiteralLike(p.initializer)||[ts.SyntaxKind.TrueKeyword,ts.SyntaxKind.FalseKeyword].includes(p.initializer.kind))).map(p=>({key:p.name.getText(sf),value:p.initializer.getText(sf)}))});
 ts.forEachChild(n,walk);
}
walk(sf);
const digest=crypto.createHash("sha256").update(raw).digest("hex");
out.push({file,digest,exports,records:records.map(({body,...x})=>({...x,bodyDigest:crypto.createHash("sha256").update(body).digest("hex")})),options});
console.log("V41_ENGINE "+JSON.stringify({file,digest,exports,options:options.slice(0,25),smallFunctions:records.filter(x=>!file.startsWith("shapes.")||x.offset>83000).slice(0,35)}));
}
fs.writeFileSync(".recovery/v41-engine-contracts.json",JSON.stringify(out,null,2));
console.log("V41_ENGINE_SUMMARY "+JSON.stringify({modules:out.length,smallFunctions:out.reduce((n,x)=>n+x.records.length,0),options:out.reduce((n,x)=>n+x.options.length,0)}));
