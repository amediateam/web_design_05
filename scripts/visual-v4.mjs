import fs from "node:fs";
import crypto from "node:crypto";
import {chromium} from "@playwright/test";
import {PNG} from "pngjs";
import pixelmatch from "pixelmatch";
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const profiles=[{width:1440,height:900,dpr:1,theme:"light"},{width:1024,height:768,dpr:1,theme:"light"},{width:768,height:1024,dpr:1,theme:"light"},{width:390,height:844,dpr:2,theme:"light"},{width:1440,height:900,dpr:1,theme:"dark"},{width:390,height:844,dpr:2,theme:"dark"}];
const routes=["/","/docs/getting-started","/changelog","/support"];
const all=[],diffs=[],shaderRows=[];
const sels=["html","body","main","header","footer","h1","h2","[data-hero]","#features","#figma","#details","#pricing","#faq","#closing","[data-scene-canvas]","[data-recovery-picker]","[data-loupe-canvas]","[data-faq]","[data-theme-toggle]"];
async function capture(target,p,route){
 const base=target==="original"?"https://dabbit.app":"http://localhost:3000";
 const ctx=await browser.newContext({viewport:{width:p.width,height:p.height},deviceScaleFactor:p.dpr,colorScheme:p.theme,reducedMotion:"reduce",acceptDownloads:false});
 try{
  await ctx.route("**/*",r=>{const q=r.request();try{return ["GET","HEAD"].includes(q.method())&&new URL(q.url()).origin===base?r.continue():r.abort()}catch{return r.abort()}});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.name));
  await page.addInitScript(()=>{
   const log={contexts:{},shaders:[],compile:[],link:[],draw:0,uniforms:{},fonts:[]};window.__v4=log;
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(k,...a){const r=get.call(this,k,...a);log.contexts[k]=(log.contexts[k]||0)+1;return r;};
   const seen=new WeakSet();
   for(const proto of [window.WebGLRenderingContext?.prototype,window.WebGL2RenderingContext?.prototype]){
    if(!proto||seen.has(proto))continue;seen.add(proto);
    for(const name of ["shaderSource","compileShader","linkProgram","drawArrays","drawElements","getUniformLocation"]){
     const fn=proto[name];if(typeof fn!=="function")continue;
     if(!Object.prototype.hasOwnProperty.call(proto,name))continue;
     proto[name]=function(...a){const result=fn.apply(this,a);
      try{if(name==="shaderSource"&&log.shaders.length<100)log.shaders.push({source:String(a[1]),type:this.getShaderParameter(a[0],this.SHADER_TYPE)});
       if(name==="compileShader")log.compile.push(!!this.getShaderParameter(a[0],this.COMPILE_STATUS));
       if(name==="linkProgram")log.link.push(!!this.getProgramParameter(a[0],this.LINK_STATUS));
       if(name==="drawArrays"||name==="drawElements")log.draw++;
       if(name==="getUniformLocation"&&typeof a[1]==="string")log.uniforms[a[1]]=(log.uniforms[a[1]]||0)+1;
      }catch{}return result;};
    }
   }
  });
  const res=await page.goto(base+route,{waitUntil:"domcontentloaded",timeout:25000});
  await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))]));
  await page.waitForTimeout(500);
  const data=await page.evaluate(selectors=>{
   const root=getComputedStyle(document.documentElement),tokens={};for(const k of root)if(k.startsWith("--")&&/^(--background|--foreground|--border|--muted|--accent|--font-|--radius|--pick|--primary|--secondary|--color-)/.test(k)){const v=root.getPropertyValue(k).trim();if(v.length<180&&!/url\(/i.test(v))tokens[k]=v;}
   const elements={};for(const s of selectors){const e=document.querySelector(s);if(!e)continue;const b=e.getBoundingClientRect(),c=getComputedStyle(e);elements[s]={x:b.x,y:b.y,width:b.width,height:b.height,fontFamily:c.fontFamily,fontSize:c.fontSize,fontWeight:c.fontWeight,lineHeight:c.lineHeight,letterSpacing:c.letterSpacing,color:c.color,background:c.backgroundColor,display:c.display,gap:c.gap,padding:c.padding,borderRadius:c.borderRadius,gridTemplateColumns:c.gridTemplateColumns};}
   return {tokens,elements,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight,style:f.style})),scrollHeight:document.documentElement.scrollHeight,scrollWidth:document.documentElement.scrollWidth,svg:document.querySelectorAll("svg").length,webgl:window.__v4};
  },sels);
  const raw=data.webgl.shaders;data.webgl.shaders=raw.map(s=>({digest:hash(s.source),type:s.type,length:s.source.length,uniforms:[...s.source.matchAll(/uniform\s+(\w+)\s+(\w+)/g)].map(m=>({type:m[1],name:m[2]}))}));
  for(const s of data.webgl.shaders)shaderRows.push({target,route,profile:p,...s});
  const screenshot=await page.screenshot({fullPage:false,animations:"disabled",scale:"css",timeout:15000});
  return {row:{target,route,profile:p,status:res?.status(),errors,...data,screenshotDigest:hash(screenshot)},screenshot};
 }finally{await ctx.close()}
}
try{
 for(const p of profiles)for(const route of routes){
  let a,b;try{a=await capture("original",p,route);all.push(a.row)}catch(e){all.push({target:"original",route,profile:p,error:e.name+": "+e.message.slice(0,180)})}
  try{b=await capture("local",p,route);all.push(b.row)}catch(e){all.push({target:"local",route,profile:p,error:e.name+": "+e.message.slice(0,180)})}
  if(a&&b){const x=PNG.sync.read(a.screenshot),y=PNG.sync.read(b.screenshot);if(x.width===y.width&&x.height===y.height){const changed=pixelmatch(x.data,y.data,null,x.width,x.height,{threshold:.1,includeAA:true});const row={route,profile:p,width:x.width,height:x.height,changed,total:x.width*x.height,ratio:changed/(x.width*x.height),scope:"viewport only; current preview vs original; not parity"};diffs.push(row);console.log("V4_DIFF "+JSON.stringify(row));}}
 }
}finally{await browser.close();fs.mkdirSync(".recovery",{recursive:true});for(const [k,v] of Object.entries({visual:all,diffs,shaders:shaderRows}))fs.writeFileSync(".recovery/v4-"+k+".json",JSON.stringify(v,null,2));}
const original=all.filter(x=>x.target==="original"&&!x.error),local=all.filter(x=>x.target==="local"&&!x.error);
console.log("V4_VISUAL "+JSON.stringify({profiles:profiles.length,routes:routes.length,original:original.length,local:local.length,diffs:diffs.length,failures:all.filter(x=>x.error).length,uniqueOriginalShaders:new Set(shaderRows.filter(x=>x.target==="original").map(x=>x.digest)).size,compilePass:original.reduce((n,x)=>n+x.webgl.compile.filter(Boolean).length,0),compileFail:original.reduce((n,x)=>n+x.webgl.compile.filter(v=>!v).length,0),linkPass:original.reduce((n,x)=>n+x.webgl.link.filter(Boolean).length,0),linkFail:original.reduce((n,x)=>n+x.webgl.link.filter(v=>!v).length,0)}));
for(const x of original.filter(x=>x.route==="/"))console.log("V4_ORIGINAL_STYLE "+JSON.stringify({profile:x.profile,tokens:x.tokens,elements:Object.fromEntries(Object.entries(x.elements).filter(([k])=>["html","body","h1","h2","[data-hero]","#features","[data-scene-canvas]"].includes(k))),fonts:x.fonts,webgl:x.webgl}).slice(0,14000));
if(!diffs.length)throw Error("No paired screenshots");
