import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
const report=JSON.parse(fs.readFileSync(".recovery/report.json","utf8"));
const modules=[];
for(const row of report.resources){
  if(row.status!==200||!row.local_raw_file||!new URL(row.final_url).pathname.match(/\.m?js$/)||row.content_type.includes("text/html"))continue;
  const code=fs.readFileSync(path.join(".recovery/raw",row.local_raw_file),"utf8");
  const ast=ts.createSourceFile(new URL(row.final_url).pathname,code,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  const counts={functions:0,namedFunctions:0,arrows:0,classes:0,variables:0,calls:0,staticImports:0,dynamicImports:0,exports:0,networkCalls:0};
  const imports=new Set(),events=new Set(),selectors=new Set(),storageOps=new Set(),globals=new Set();
  const literal=n=>n&&ts.isStringLiteralLike(n)?n.text:null;
  const addImport=n=>{const v=literal(n);if(v&&v.startsWith(".")&&!v.includes("?")&&!v.includes("#")&&v.length<250)imports.add(v)};
  function walk(n){
    if(ts.isFunctionLike(n)){counts.functions++;if(n.name&&ts.isIdentifier(n.name))counts.namedFunctions++}
    if(ts.isArrowFunction(n))counts.arrows++;
    if(ts.isClassDeclaration(n)||ts.isClassExpression(n))counts.classes++;
    if(ts.isVariableDeclaration(n))counts.variables++;
    if(ts.isImportDeclaration(n)){counts.staticImports++;addImport(n.moduleSpecifier)}
    if(ts.isExportDeclaration(n)||ts.isExportAssignment(n)){counts.exports++;if(ts.isExportDeclaration(n)&&n.moduleSpecifier)addImport(n.moduleSpecifier)}
    if(ts.isIdentifier(n)&&["window","document","localStorage","sessionStorage","matchMedia","navigator","AudioContext","requestAnimationFrame","IntersectionObserver","ResizeObserver"].includes(n.text))globals.add(n.text);
    if(ts.isCallExpression(n)){
      counts.calls++;
      const e=n.expression;
      if(e.kind===ts.SyntaxKind.ImportKeyword){counts.dynamicImports++;addImport(n.arguments[0])}
      const name=ts.isIdentifier(e)?e.text:ts.isPropertyAccessExpression(e)?e.name.text:"";
      const arg=literal(n.arguments[0]);
      if(name==="fetch"||name==="XMLHttpRequest")counts.networkCalls++;
      if((name==="addEventListener"||name==="removeEventListener")&&arg&&/^[a-zA-Z0-9:_-]{1,80}$/.test(arg))events.add(arg);
      if(["querySelector","querySelectorAll","getElementById","closest","matches"].includes(name)&&arg)selectors.add(arg);
      if(["getItem","setItem","removeItem","clear"].includes(name)&&ts.isPropertyAccessExpression(e)&&/^(?:window\.)?(?:localStorage|sessionStorage)$/.test(e.expression.getText(ast)))storageOps.add(e.expression.getText(ast)+"."+name);
    }
    ts.forEachChild(n,walk);
  }
  walk(ast);
  modules.push({url:row.final_url,sha256:row.sha256,bytes:row.bytes,parseDiagnostics:ast.parseDiagnostics.length,counts,imports:[...imports].sort(),events:[...events].sort(),selectorCount:selectors.size,storageOps:[...storageOps].sort(),browserGlobals:[...globals].sort()});
}
const out={origin:report.origin,modules,externalMapCount:report.valid_map_count,inlineMapCount:report.resources.filter(r=>r.inline_map?.valid_map).length,limitations:["AST syntactic counts are not original component boundaries","selectors counted but not disclosed","no credential values or upstream source code emitted","indirect calls and runtime-only behavior need separate review"]};
fs.writeFileSync(".recovery/bundle-ast.json",JSON.stringify(out,null,2));
console.log(JSON.stringify({modules:modules.length,externalMaps:out.externalMapCount,inlineMaps:out.inlineMapCount,parseDiagnostics:modules.reduce((n,r)=>n+r.parseDiagnostics,0),totalFunctions:modules.reduce((n,r)=>n+r.counts.functions,0)}));
for(const r of modules)console.log(JSON.stringify({file:r.url.split("/").pop(),counts:r.counts,imports:r.imports,events:r.events,selectors:r.selectorCount,storage:r.storageOps,globals:r.browserGlobals}));
if(!modules.length)throw new Error("No public JavaScript acquired; evidence incomplete");
