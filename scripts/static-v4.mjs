import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import ts from "typescript";
import postcss from "postcss";
const dir=".recovery", input=dir+"/ast-input",report=JSON.parse(fs.readFileSync(dir+"/report.json","utf8"));
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
const patterns={shapes:/^shapes\./,picker:/^PickerStill\./,loupe:/^loupe\./,layout:/^BaseLayout\./,hero:/^Hero\./,heroScene:/^HeroScene\./,pad:/^PadScene\./,gsap:/^gsap\./,sounds:/^sounds\./};
const locks={shapes:"ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7",picker:"9aff6e48f97807aba28f95b0d702b58df65a2658a20b660b2fd519e32744d82c",loupe:"6d0868e4d8ed27d0f1af3c844eca0114f2a43ee10ca68cb60e13d1757535d007",layout:"c83205faf655f8acd5d30570ffa90ce07d21aeb31efb1416fb4175ffde8f1672",gsap:"f30afe8d590dd610d27a820b0a1f02833d13deb4668e09a00fbf50cbf693bb43"};
const files=fs.readdirSync(input).filter(n=>n.endsWith(".js"));
const math=[],gpu=[],timelines=[],exports=[],versions=[],moduleRows=[];
const glMethods=new Set(["createShader","shaderSource","compileShader","createProgram","attachShader","linkProgram","getShaderParameter","getProgramParameter","getUniformLocation","uniform1f","uniform2f","uniform3f","uniform4f","uniform1i","uniformMatrix3fv","uniformMatrix4fv","drawArrays","drawElements","getContext","texImage2D","bufferData","viewport","readPixels"]);
const timelineMethods=new Set(["timeline","to","from","fromTo","set","add","addLabel","play","pause","restart","kill"]);
const key=n=>ts.isIdentifier(n)?n.text:ts.isStringLiteralLike(n)?n.text:null;
const numeric=n=>ts.isNumericLiteral(n)?Number(n.text):ts.isPrefixUnaryExpression(n)&&n.operator===ts.SyntaxKind.MinusToken&&ts.isNumericLiteral(n.operand)?-Number(n.operand.text):null;
function settings(n){if(!n||!ts.isObjectLiteralExpression(n))return null;const o={};for(const p of n.properties)if(ts.isPropertyAssignment(p)){const k=key(p.name);if(!k||!["duration","delay","ease","stagger","repeat","yoyo","immediateRender","overwrite","start","end","scrub","threshold","rootMargin","lerp","smoothWheel","syncTouch","autoRaf","autoToggle","wheelMultiplier","touchMultiplier"].includes(k))continue;const v=numeric(p.initializer);if(v!==null)o[k]=v;else if(ts.isStringLiteralLike(p.initializer)&&p.initializer.text.length<100)o[k]=p.initializer.text;else if([ts.SyntaxKind.TrueKeyword,ts.SyntaxKind.FalseKeyword].includes(p.initializer.kind))o[k]=p.initializer.kind===ts.SyntaxKind.TrueKeyword;}return Object.keys(o).length?o:null;}
for(const file of files){const group=Object.entries(patterns).find(([,r])=>r.test(file))?.[0];if(!group)continue;
 const raw=fs.readFileSync(path.join(input,file)),digest=hash(raw);
 if(locks[group]&&locks[group]!==digest)throw Error("digest drift "+group);
 const ast=ts.createSourceFile(file,raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const rows={file,group,digest,math:0,gpu:0,timeline:0,shaderCandidates:0};
 let scope=null;
 function walk(n){const prior=scope;if(ts.isFunctionLike(n))scope=n.getStart();
  if(ts.isCallExpression(n)||ts.isNewExpression(n)){
   const e=n.expression,name=ts.isPropertyAccessExpression(e)?e.name.text:ts.isIdentifier(e)?e.text:"";
   const args=n.arguments||[];
   if(ts.isPropertyAccessExpression(e)&&ts.isIdentifier(e.expression)&&e.expression.text==="Math"){math.push({file,scope,offset:n.getStart(),method:name,constants:args.map(numeric)});rows.math++;}
   if(glMethods.has(name)){gpu.push({file,scope,offset:n.getStart(),kind:"call",method:name,constants:args.map(numeric),strings:args.filter(ts.isStringLiteralLike).map(a=>a.text.length<=60&&/^[\w.-]+$/.test(a.text)?a.text:null)});rows.gpu++;}
   if(timelineMethods.has(name)){const options=args.map(settings).filter(Boolean);if(options.length||name==="timeline"){timelines.push({file,scope,offset:n.getStart(),method:name,options});rows.timeline++;}}
  }
  if(ts.isStringLiteralLike(n)||ts.isNoSubstitutionTemplateLiteral(n)||ts.isTemplateExpression(n)){
   const s=ts.isTemplateExpression(n)?n.getText(ast):n.text;
   if(s&&s.length>80&&/(gl_Position|gl_FragColor|#version 300 es|precision (?:highp|mediump) float|uniform (?:float|vec[234]|sampler2D))/.test(s)){
    gpu.push({file,scope,offset:n.getStart(),kind:"shader-candidate",length:s.length,digest:hash(s),version:s.match(/#version\s+\d+\s*es/)?.[0]||null,uniforms:[...s.matchAll(/uniform\s+(\w+)\s+(\w+)/g)].map(m=>({type:m[1],name:m[2]}))});rows.shaderCandidates++;}
  }
  if(ts.isObjectLiteralExpression(n)&&group==="layout"){const o=settings(n);if(o&&Object.keys(o).some(k=>["lerp","smoothWheel","syncTouch","autoRaf","autoToggle","wheelMultiplier","touchMultiplier"].includes(k)))timelines.push({file,scope,offset:n.getStart(),method:"scroll-options",options:[o]});}
  if(ts.isExportDeclaration(n)&&n.exportClause&&ts.isNamedExports(n.exportClause))for(const spec of n.exportClause.elements)exports.push({file,name:spec.name.text,local:spec.propertyName?.text??spec.name.text});
  if(ts.isStringLiteralLike(n)&&/^\d+\.\d+\.\d+$/.test(n.text))versions.push({file,offset:n.getStart(),version:n.text});
  ts.forEachChild(n,walk);scope=prior;
 }
 walk(ast);moduleRows.push(rows);
 // Only tiny top-level Shapes exports: semantic review of expressions, never whole bundles.
 if(group==="shapes"){const named=new Set(exports.filter(x=>x.file===file).map(x=>x.local));for(const n of ast.statements){
  if(ts.isFunctionDeclaration(n)&&n.name&&named.has(n.name.text)){console.log("V4_SHAPES_EXPORT "+JSON.stringify({name:n.name.text,offset:n.getStart(),size:n.getWidth(ast),parameters:n.parameters.length,body:n.getWidth(ast)<=700?n.getText(ast):null}));}
  if(ts.isVariableStatement(n))for(const d of n.declarationList.declarations)if(ts.isIdentifier(d.name)&&named.has(d.name.text))console.log("V4_SHAPES_EXPORT "+JSON.stringify({name:d.name.text,offset:d.getStart(),size:d.getWidth(ast),body:d.getWidth(ast)<=500?d.getText(ast):null}));
 }}
}
const tokens=[],fonts=[],breakpoints=[],svgProfiles=[];
const cssSources=report.resources.filter(r=>r.status===200&&r.local_raw_file&&new URL(r.final_url).pathname.endsWith(".css"));
for(const r of cssSources){const raw=fs.readFileSync(dir+"/raw/"+r.local_raw_file),ast=postcss.parse(raw.toString("utf8"));
 ast.walkDecls(d=>{if(d.prop.startsWith("--")&&d.prop.length<100&&d.value.length<180&&!/url\(|data:|https?:/i.test(d.value))tokens.push({selector:d.parent?.selector||null,property:d.prop,value:d.value,offset:d.source?.start?.offset});});
 ast.walkAtRules(a=>{if(a.name==="font-face"){const props={};a.walkDecls(d=>{if(["font-family","font-weight","font-style","font-display","unicode-range"].includes(d.prop))props[d.prop]=d.value;});fonts.push(props);}if(a.name==="media")breakpoints.push(a.params);});
}
const v2svg=JSON.parse(fs.readFileSync(dir+"/v2-svg.json","utf8"));for(const s of v2svg)svgProfiles.push(s);
const out={moduleRows,math,gpu,timelines,exports,versions,tokens,fonts,breakpoints:[...new Set(breakpoints)],svgProfiles};
for(const [k,v] of Object.entries(out))fs.writeFileSync(dir+"/v4-"+k+".json",JSON.stringify(v,null,2));
console.log("V4_STATIC "+JSON.stringify({modules:moduleRows.length,mathCalls:math.length,gpuRecords:gpu.length,shaderCandidates:gpu.filter(x=>x.kind==="shader-candidate").length,timelineRecords:timelines.length,exports:exports.length,tokenDeclarations:tokens.length,fontFaces:fonts.length,mediaQueries:out.breakpoints.length,svg:svgProfiles.length}));
for(const m of moduleRows)console.log("V4_MODULE "+JSON.stringify(m));
console.log("V4_VERSIONS "+JSON.stringify(versions));
console.log("V4_TOKENS "+JSON.stringify(tokens.filter(t=>t.selector&&/^(?::root|\.dark|\.light|html)(?:$|[, :])/.test(t.selector)&&/^(--background|--foreground|--border|--muted|--accent|--font-|--radius|--pick)/.test(t.property)).slice(0,80)));
console.log("V4_FONTS "+JSON.stringify(fonts));
console.log("V4_SCROLL "+JSON.stringify(timelines.filter(x=>x.method==="scroll-options")));
