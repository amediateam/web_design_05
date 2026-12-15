import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const dir=".recovery/ast-input", names=fs.readdirSync(dir).filter(x=>x.endsWith(".js"));
const sf=Object.fromEntries(names.map(f=>[f,ts.createSourceFile(f,fs.readFileSync(path.join(dir,f),"utf8"),ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS)]));
const modules=[];
const target=/^(?:pick\.|shapes\.|loupe\.|sounds\.|HeroScene\.|PadScene\.|BaseLayout\.|PickerStill\.)/;
const keep=/^[a-zA-Z_$][a-zA-Z0-9_$-]{0,100}$/;
function describe(n,depth=0){
 if(!n||depth>5)return null;
 if(ts.isIdentifier(n))return {id:n.text};
 if(ts.isNumericLiteral(n))return {number:Number(n.text)};
 if(ts.isStringLiteralLike(n))return {string:n.text.length<80&&(/^[\w# .:\-[\]]+$/.test(n.text))?n.text:"[omitted]"};
 if(ts.isPropertyAccessExpression(n))return {get:describe(n.expression,depth+1),property:n.name.text};
 if(ts.isElementAccessExpression(n))return {get:describe(n.expression,depth+1),index:describe(n.argumentExpression,depth+1)};
 if(ts.isCallExpression(n))return {call:describe(n.expression,depth+1),args:n.arguments.map(a=>describe(a,depth+1))};
 if(ts.isObjectLiteralExpression(n))return {object:n.properties.map(p=>p.name?.getText(n.getSourceFile())).filter(x=>x&&keep.test(x))};
 if(ts.isBinaryExpression(n))return {op:ts.tokenToString(n.operatorToken.kind),left:describe(n.left,depth+1),right:describe(n.right,depth+1)};
 if(ts.isPrefixUnaryExpression(n))return {unary:ts.tokenToString(n.operator),arg:describe(n.operand,depth+1)};
 if(ts.isConditionalExpression(n))return {conditional:[describe(n.condition,depth+1),describe(n.whenTrue,depth+1),describe(n.whenFalse,depth+1)]};
 if(ts.isParenthesizedExpression(n))return describe(n.expression,depth+1);
 return {kind:ts.SyntaxKind[n.kind]};
}
for(const [file,ast] of Object.entries(sf)){
 const imports=[], calls=[], signatures=[], pickFacts=[];
 for(const n of ast.statements)if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)&&target.test(path.basename(n.moduleSpecifier.text))){
   const b=n.importClause?.namedBindings;if(b&&ts.isNamedImports(b))for(const e of b.elements)imports.push({from:path.basename(n.moduleSpecifier.text),export:e.propertyName?.text??e.name.text,local:e.name.text});
 }
 const imported=new Map(imports.map(i=>[i.local,i]));
 function walk(n){
  if(ts.isCallExpression(n)&&ts.isIdentifier(n.expression)&&imported.has(n.expression.text))calls.push({...imported.get(n.expression.text),offset:n.getStart(),arguments:n.arguments.map(a=>describe(a))});
  if(/^pick\./.test(file)){
   if(ts.isFunctionDeclaration(n))signatures.push({name:n.name?.text,parameters:n.parameters.map(p=>({name:p.name.getText(ast),default:p.initializer?describe(p.initializer):null}))});
   if(ts.isVariableDeclaration(n)&&n.initializer)pickFacts.push({declaration:n.name.getText(ast),initializer:describe(n.initializer)});
   if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken)pickFacts.push({assignment:describe(n)});
   if(ts.isCallExpression(n))pickFacts.push({call:describe(n)});
   if(ts.isIfStatement(n))pickFacts.push({condition:describe(n.expression)});
  }
  ts.forEachChild(n,walk);
 }
 walk(ast);
 if(imports.length||pickFacts.length)modules.push({file,imports,calls,signatures,pickFacts});
}
fs.writeFileSync(".recovery/v3-contracts.json",JSON.stringify(modules,null,2));
console.log("V3_CONTRACTS "+JSON.stringify({modules:modules.length,callSites:modules.reduce((n,m)=>n+m.calls.length,0)}));
for(const m of modules)if(/^pick\./.test(m.file)||m.calls.some(c=>/^pick\./.test(c.from)))console.log("V3_PICK_CONTRACT "+JSON.stringify({file:m.file,signatures:m.signatures,pickFacts:m.pickFacts,calls:m.calls.filter(c=>/^pick\./.test(c.from))}));
