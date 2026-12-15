import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import crypto from "node:crypto";
const dir=".recovery", root=path.resolve(dir,"ast-input");
const names=fs.readdirSync(root).filter(x=>x.endsWith(".js"));
const files=names.map(x=>path.join(root,x));
const program=ts.createProgram(files,{allowJs:true,noLib:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,types:[]});
const ck=program.getTypeChecker(), fileSet=new Set(files);
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
const id=n=>path.basename(n.getSourceFile().fileName)+":"+n.getStart();
const groups={Shapes:/^shapes\./,PickerStill:/^PickerStill\./,Loupe:/^loupe\./,Pick:/^pick\./,Sounds:/^sounds\./,BaseLayout:/^BaseLayout\./,HeroScene:/^HeroScene\./,PadScene:/^PadScene\./,GSAP:/^gsap\./,Theme:/^ThemeToggle\./};
const browser=new Set(["document","window","navigator","matchMedia","localStorage","sessionStorage","AudioContext","webkitAudioContext","ResizeObserver","IntersectionObserver","requestAnimationFrame","cancelAnimationFrame","performance","fetch","Image","CustomEvent","PointerEvent","HTMLCanvasElement","Path2D"]);
const functions=[],refs=[],edges=[],exports=[],facts=[],modules=[];
const loc=n=>({file:path.basename(n.getSourceFile().fileName),offset:n.getStart(),end:n.end});
const fnOf=n=>{for(let p=n;p;p=p.parent)if(ts.isFunctionLike(p))return p;return null};
const decls=n=>{try{let s=ck.getSymbolAtLocation(n);if(s?.flags&ts.SymbolFlags.Alias)s=ck.getAliasedSymbol(s);return (s?.declarations||[]).filter(d=>fileSet.has(d.getSourceFile().fileName))}catch{return []}};
const isUse=n=>{const p=n.parent;if(!p)return false;if((ts.isPropertyAccessExpression(p)||ts.isPropertyAssignment(p)||ts.isMethodDeclaration(p)||ts.isBindingElement(p)||ts.isVariableDeclaration(p)||ts.isParameter(p)||ts.isFunctionDeclaration(p)||ts.isFunctionExpression(p)||ts.isClassDeclaration(p))&&p.name===n)return false;if(ts.isImportSpecifier(p)||ts.isExportSpecifier(p)||ts.isImportClause(p)||ts.isNamespaceImport(p)||ts.isLabeledStatement(p)||ts.isBreakStatement(p)||ts.isContinueStatement(p))return false;return true};
const targetFn=d=>{if(ts.isFunctionLike(d))return d;if(ts.isVariableDeclaration(d)&&d.initializer&&ts.isFunctionLike(d.initializer))return d.initializer;return null};
const sel=/^(?:\[data-[\w-]+(?:=[^\]]+)?\]|[.#][\w-]+|canvas|summary|details)$/;
const methods=new Set(["getContext","getImageData","putImageData","drawImage","fillRect","clearRect","arc","ellipse","moveTo","lineTo","bezierCurveTo","quadraticCurveTo","fill","stroke","save","restore","translate","rotate","scale","setTransform","setPointerCapture","releasePointerCapture","getBoundingClientRect","createOscillator","createGain","createBuffer","createBufferSource","decodeAudioData","linearRampToValueAtTime","exponentialRampToValueAtTime","setValueAtTime","start","stop","connect","disconnect","resume","suspend","timeline","to","fromTo","set","matchMedia","observe","querySelector","querySelectorAll"]);
for(const f of files){
 const sf=program.getSourceFile(f),file=path.basename(f),group=Object.entries(groups).find(([,r])=>r.test(file))?.[0]||"Other";
 const m={file,group,sha256:hash(sf.text),functions:0,refs:0,captured:0,resolved:0,mathCalls:0,methods:{},selectors:[],browserGlobals:[]};
 const selectors=new Set(),globals=new Set();
 let stack=[];
 function walk(n){
  let rec=null;
  if(ts.isFunctionLike(n)){
   rec={id:id(n),parent:stack.at(-1)?.id??null,group,...loc(n),kind:ts.SyntaxKind[n.kind],parameters:n.parameters.length,name:n.name?.text??null,mathCalls:0,browserUses:0,captured:0,unresolved:0,calls:0};
   functions.push(rec);stack.push(rec);m.functions++;
  }
  const cur=stack.at(-1);
  if(ts.isIdentifier(n)&&isUse(n)){
   const ds=decls(n),name=n.text,owner=cur?.id??file+":module";
   m.refs++;
   if(ds.length)m.resolved++;
   if(browser.has(name)&&!ds.length){globals.add(name);if(cur)cur.browserUses++}
   const targets=ds.map(d=>{const enclosing=fnOf(d.parent);return {...loc(d),scope:enclosing?id(enclosing):path.basename(d.getSourceFile().fileName)+":module"}});
   const capture=!!cur&&targets.some(t=>t.scope!==cur.id);
   if(capture){cur.captured++;m.captured++}
   if(cur&&!ds.length)cur.unresolved++;
   refs.push({scope:owner,name,...loc(n),targets,capture});
  }
  if(ts.isCallExpression(n)||ts.isNewExpression(n)){
   if(cur)cur.calls++;
   const e=n.expression,callee=ts.isPropertyAccessExpression(e)?e.name:e;
   const name=ts.isIdentifier(callee)?callee.text:"";
   if(ts.isPropertyAccessExpression(e)&&ts.isIdentifier(e.expression)&&e.expression.text==="Math"){m.mathCalls++;if(cur)cur.mathCalls++;}
   if(methods.has(name))m.methods[name]=(m.methods[name]||0)+1;
   const a=n.arguments?.[0];if(a&&ts.isStringLiteralLike(a)&&sel.test(a.text))selectors.add(a.text);
   const dest=decls(callee).map(targetFn).filter(Boolean);
   for(const d of dest)edges.push({from:cur?.id??file+":module",to:id(d),...loc(n)});
  }
  if(ts.isExportDeclaration(n)&&n.exportClause&&ts.isNamedExports(n.exportClause))for(const spec of n.exportClause.elements)exports.push({file,name:spec.name.text,local:spec.propertyName?.text??spec.name.text,targets:decls(spec.name).map(loc)});
  ts.forEachChild(n,walk);
  if(rec)stack.pop();
 }
 walk(sf);m.selectors=[...selectors];m.browserGlobals=[...globals];modules.push(m);
}
const adjacency=new Map(functions.map(f=>[f.id,new Set()]));
for(const e of edges)if(adjacency.has(e.from)&&adjacency.has(e.to))adjacency.get(e.from).add(e.to);
let idx=0;const index=new Map(),low=new Map(),active=new Set(),stack=[],scc=[];
function visit(v){index.set(v,idx);low.set(v,idx++);stack.push(v);active.add(v);for(const w of adjacency.get(v)){if(!index.has(w)){visit(w);low.set(v,Math.min(low.get(v),low.get(w)))}else if(active.has(w))low.set(v,Math.min(low.get(v),index.get(w)))}if(low.get(v)===index.get(v)){const c=[];let w;do{w=stack.pop();active.delete(w);c.push(w)}while(w!==v);if(c.length>1||adjacency.get(v).has(v))scc.push(c)}}
for(const v of adjacency.keys())if(!index.has(v))visit(v);
for(const f of functions)f.classification=f.browserUses?"BROWSER_DIRECT":f.mathCalls?"MATH_CANDIDATE":"UNCLASSIFIED";
const summary={modules:modules.length,functions:functions.length,references:refs.length,resolvedReferences:refs.filter(x=>x.targets.length).length,captures:refs.filter(x=>x.capture).length,directFunctionEdges:edges.length,recursiveGroups:scc.length,mathCandidates:functions.filter(f=>f.classification==="MATH_CANDIDATE").length,browserDirect:functions.filter(f=>f.classification==="BROWSER_DIRECT").length,exports:exports.length};
for(const [k,v] of Object.entries({summary,modules,functions,refs,edges,exports,scc}))fs.writeFileSync(dir+"/v3-"+k+".json",JSON.stringify(v,null,2));
console.log("V3_SCOPE "+JSON.stringify(summary));
for(const m of modules)console.log("V3_MODULE "+JSON.stringify(m));
console.log("V3_EXPORTS "+JSON.stringify(exports.map(({file,name,local,targets})=>({file,name,local,targets}))));
