import fs from "node:fs";import ts from "typescript";const dir=".recovery/ast-input";
for(const prefix of ["shapes.","PickerStill.","HeroMark.Y","Menu.","digits.","BaseLayout.","loupe."]){
 const name=fs.readdirSync(dir).find(f=>f.startsWith(prefix));const sf=ts.createSourceFile(name,fs.readFileSync(dir+"/"+name,"utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 if(prefix==="shapes."){console.log("V42_SHAPE_CONSTANTS "+JSON.stringify(sf.text.slice(85150,85227)));const n=sf.statements.find(n=>ts.isFunctionDeclaration(n)&&n.getStart(sf)===85227);if(n)console.log("V42_SHAPE_SIGNATURE "+JSON.stringify({signature:n.parameters.map(p=>p.getText(sf)),head:n.getText(sf).slice(0,1400),tail:n.getText(sf).slice(-1500)}));}
 if(prefix==="loupe."){const rows=[];function walk(n){if(ts.isVariableDeclaration(n)&&n.getWidth(sf)<1000&&n.getStart(sf)<6800)rows.push({name:n.name.getText(sf),offset:n.getStart(sf),source:n.getText(sf)});ts.forEachChild(n,walk);}walk(sf);console.log("V42_LOUPE_SETUP "+JSON.stringify(rows));}
 if(prefix==="PickerStill.")console.log("V42_PICKER_SETUP "+JSON.stringify({head:sf.text.slice(42900,43380),tail:sf.text.slice(45000,45598)}));
 if(prefix==="digits.")console.log("V42_DIGIT_CONSTANTS "+JSON.stringify(sf.text.slice(0,130)));
 if(prefix==="Menu.")console.log("V42_MENU_SETUP "+JSON.stringify(sf.text.slice(23550,25319)));
}
