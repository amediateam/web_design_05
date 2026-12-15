import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import ts from "typescript";
import {chromium} from "@playwright/test";
const hash=s=>crypto.createHash("sha256").update(s).digest("hex");
const expectedVertex="43b19ec60a37cafe3925046c9646eb03ec8d896f48fd68c895da03666f295dc6";
const expectedFragment="9a1564ef9568cf581d41a69d791870c8d70f573603ceb8103fb7314d4d5438f7";
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const result={status:"HOLD",attempts:[],original:null,replay:null};
fs.mkdirSync(".recovery",{recursive:true});
try{
 let pair;
 for(let attempt=1;attempt<=3&&!pair;attempt++){
  const ctx=await browser.newContext({viewport:{width:1440,height:900},colorScheme:"light",reducedMotion:attempt===2?"no-preference":"reduce",acceptDownloads:false});
  try{
   await ctx.route("**/*",r=>{const q=r.request();try{return ["GET","HEAD"].includes(q.method())&&new URL(q.url()).origin==="https://dabbit.app"?r.continue():r.abort()}catch{return r.abort()}});
   const page=await ctx.newPage();
   await page.addInitScript(()=>{
    window.__paperV4=[];
    const proto=WebGL2RenderingContext.prototype,original=proto.linkProgram;
    proto.linkProgram=function(p){const value=original.call(this,p);try{
     if(!this.getProgramParameter(p,this.LINK_STATUS))return value;
     const shaders=(this.getAttachedShaders(p)||[]).map(s=>({type:this.getShaderParameter(s,this.SHADER_TYPE),source:this.getShaderSource(s)}));
     const uniforms=Array.from({length:this.getProgramParameter(p,this.ACTIVE_UNIFORMS)},(_,i)=>this.getActiveUniform(p,i)).filter(Boolean).map(a=>({name:a.name,type:a.type,size:a.size})).sort((a,b)=>a.name.localeCompare(b.name));
     const attributes=Array.from({length:this.getProgramParameter(p,this.ACTIVE_ATTRIBUTES)},(_,i)=>this.getActiveAttrib(p,i)).filter(Boolean).map(a=>({name:a.name,type:a.type,size:a.size})).sort((a,b)=>a.name.localeCompare(b.name));
     if(window.__paperV4.length<20)window.__paperV4.push({shaders,uniforms,attributes,stack:String(new Error().stack||"").split("\n").slice(1,6)});
    }catch{}return value;};
   });
   await page.goto("https://dabbit.app/",{waitUntil:"domcontentloaded",timeout:25000});
   await page.waitForFunction(()=>window.__paperV4.some(p=>p.shaders.length===2),null,{timeout:12000});
   const records=await page.evaluate(()=>window.__paperV4);
   const found=records.find(p=>p.shaders.some(s=>s.type===35633&&hash(s.source||"")===expectedVertex)&&p.shaders.some(s=>s.type===35632&&hash(s.source||"")===expectedFragment));
   result.attempts.push({attempt,programs:records.length,matched:!!found});
   if(found){
    pair={vertex:found.shaders.find(s=>s.type===35633).source,fragment:found.shaders.find(s=>s.type===35632).source};
    result.original={vertexDigest:hash(pair.vertex),fragmentDigest:hash(pair.fragment),uniforms:found.uniforms,attributes:found.attributes,stack:found.stack};
   }
  }catch(e){result.attempts.push({attempt,error:e.name+": "+e.message.slice(0,160)});}finally{await ctx.close();}
 }
 if(pair){
  if(process.argv.includes("--save-source")){fs.mkdirSync(".recovery/paper-source",{recursive:true});fs.writeFileSync(".recovery/paper-source/vertex.glsl",pair.vertex);fs.writeFileSync(".recovery/paper-source/fragment.glsl",pair.fragment);}
  const source=fs.readFileSync("src/features/paper/engine/paper-program.ts","utf8");
  const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const ctx=await browser.newContext();await ctx.route("**/*",r=>r.abort());
  try{
   const page=await ctx.newPage();await page.setContent("<html><body></body></html>");
   const replay=await page.evaluate(({code,pair})=>{
    const gl=document.createElement("canvas").getContext("webgl2");if(!gl)throw Error("WebGL2 unavailable");
    const local=new Function("const exports={};"+code+";return exports;")();
    const p=local.createPaperProgram(gl,pair),live=gl.isProgram(p.program);
    const data={uniforms:p.uniforms,attributes:p.attributes,live};p.dispose();p.dispose();
    return {...data,disposed:!gl.isProgram(p.program),error:gl.getError()};
   },{code,pair});
   assert.equal(replay.live,true);assert.equal(replay.disposed,true);assert.equal(replay.error,0);assert.deepEqual(replay.uniforms,result.original.uniforms);assert.deepEqual(replay.attributes,result.original.attributes);
   result.replay=replay;result.status="PASS";
  }finally{await ctx.close();}
 }
}finally{await browser.close();fs.writeFileSync(".recovery/v4-paper-oracle.json",JSON.stringify(result,null,2));console.log("V4_PAPER_ORACLE "+JSON.stringify({status:result.status,attempts:result.attempts,uniforms:result.replay?.uniforms.length,attributes:result.replay?.attributes.length,stack:result.original?.stack}));}
if(result.status!=="PASS")throw Error("Paper shader fixture not captured; parity remains HOLD");
