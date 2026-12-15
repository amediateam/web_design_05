import fs from "node:fs";
import assert from "node:assert/strict";
import ts from "typescript";
import {chromium} from "@playwright/test";
const pair={vertex:fs.readFileSync(".recovery/paper-source/vertex.glsl","utf8"),fragment:fs.readFileSync(".recovery/paper-source/fragment.glsl","utf8")};
const trace=JSON.parse(fs.readFileSync(".recovery/v41-paper-trace.json","utf8"));
const compile=p=>ts.transpileModule(fs.readFileSync(p,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const program=compile("src/features/paper/engine/paper-program.ts"),uniform=compile("src/features/paper/engine/hero-paper-uniforms.ts");
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});let rows=[];
try{
 const context=await browser.newContext();await context.route("**/*",r=>r.abort());const page=await context.newPage();await page.setContent("<html><body></body></html>");
 for(const p of trace.filter(p=>!p.error)){
  const first=p.afterTheme.log.programs[0];assert.ok(first);
  const records=p.afterTheme.log.uniforms.filter(u=>u.location?.program===first.program);
  const initial={};for(const r of records)if(!(r.location.name in initial))initial[r.location.name]=r.args.length===1?r.args[0]:r.args;
  const frame={time:initial.u_time,width:initial.u_resolution[0],height:initial.u_resolution[1],pixelRatio:initial.u_pixelRatio};
  const actual=await page.evaluate(({pair,program,uniform,frame})=>{
   const p=new Function("const exports={};"+program+";return exports;")(),u=new Function("const exports={};"+uniform+";return exports;")();
   const gl=document.createElement("canvas").getContext("webgl2");if(!gl)throw Error("No WebGL2");
   const compiled=p.createPaperProgram(gl,pair);u.applyHeroPaperInitial(gl,compiled.program);u.applyHeroPaperFrame(gl,compiled.program,frame);
   const values={};for(const a of compiled.uniforms){const v=gl.getUniform(compiled.program,gl.getUniformLocation(compiled.program,a.name));values[a.name]=ArrayBuffer.isView(v)?Array.from(v):typeof v==="boolean"?Number(v):v;}
   compiled.dispose();return {values,error:gl.getError()};
  },{pair,program,uniform,frame});
  assert.equal(actual.error,0);assert.equal(Object.keys(actual.values).length,25);
  for(const [k,v] of Object.entries(actual.values)){const expected=initial[k];assert.notEqual(expected,undefined,k);const a=Array.isArray(v)?v:[v],b=Array.isArray(expected)?expected:[expected];assert.equal(a.length,b.length,k);for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i]-b[i])<=1e-5,k+": "+a[i]+" vs "+b[i]);}
  rows.push({profile:p.profile,uniforms:Object.keys(actual.values).length,frame,values:actual.values});
 }
 assert.equal(rows.length,3);
}finally{await browser.close();fs.writeFileSync(".recovery/v41-uniform-oracle.json",JSON.stringify(rows,null,2));}
console.log("V41_UNIFORM_ORACLE "+JSON.stringify({profiles:rows.length,uniformChecks:rows.reduce((n,x)=>n+x.uniforms,0)}));
