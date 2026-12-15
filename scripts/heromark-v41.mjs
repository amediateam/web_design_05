import fs from "node:fs";
import crypto from "node:crypto";
import ts from "typescript";
import {chromium} from "@playwright/test";
const dir=".recovery";fs.mkdirSync(dir,{recursive:true});
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const origin="https://dabbit.app",hero=origin+"/_astro/HeroMark.Yc5qrnLK.js";
const vertex="43b19ec60a37cafe3925046c9646eb03ec8d896f48fd68c895da03666f295dc6",fragment="9a1564ef9568cf581d41a69d791870c8d70f573603ceb8103fb7314d4d5438f7";
const response=await fetch(hero,{redirect:"error",signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error("HeroMark HTTP "+response.status);
const raw=Buffer.from(await response.arrayBuffer()),source=raw.toString("utf8"),digest=hash(raw);
const sf=ts.createSourceFile("HeroMark.js",source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const strings=[],imports=[],methods=[],versions=[],shaderNodes=[];
const gpu=/^(?:shaderSource|compileShader|linkProgram|createTexture|bindTexture|texImage2D|texParameteri|uniform\w+|drawArrays|drawElements|requestAnimationFrame|cancelAnimationFrame|deleteTexture|deleteProgram|viewport|bufferData)$/;
function walk(n){
 if(ts.isStringLiteralLike(n)){const s=n.text;if(/^\d+\.\d+\.\d+$/.test(s))versions.push({offset:n.getStart(),version:s});if(s.length>80&&/(gl_Position|gl_FragColor|#version 300 es|uniform\s+\w+\s+u_)/.test(s)){strings.push({offset:n.getStart(),length:s.length,sha256:hash(s),uniforms:[...s.matchAll(/uniform\s+(\w+)\s+(\w+)/g)].map(m=>m[2])});shaderNodes.push(s);}}
 if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier))imports.push(n.moduleSpecifier.text);
 if(ts.isCallExpression(n)){const e=n.expression,name=ts.isPropertyAccessExpression(e)?e.name.text:ts.isIdentifier(e)?e.text:"";if(gpu.test(name))methods.push({offset:n.getStart(),name});if(e.kind===ts.SyntaxKind.ImportKeyword&&ts.isStringLiteralLike(n.arguments[0]))imports.push(n.arguments[0].text);}
 ts.forEachChild(n,walk);
}
walk(sf);
const mapResponse=await fetch(hero+".map",{redirect:"manual",signal:AbortSignal.timeout(10000)});let validMap=false;if(mapResponse.ok){try{const m=await mapResponse.json();validMap=m.version===3&&Array.isArray(m.sources)&&typeof m.mappings==="string";}catch{}}
const assets=new Map(),profiles=[];
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const profile of [{width:1440,height:900,reduce:false},{width:1440,height:900,reduce:true},{width:390,height:844,reduce:false}]){
 const ctx=await browser.newContext({viewport:{width:profile.width,height:profile.height},reducedMotion:profile.reduce?"reduce":"no-preference",acceptDownloads:false});
 try{
 await ctx.route("**/*",r=>{const q=r.request();try{return ["GET","HEAD"].includes(q.method())&&new URL(q.url()).origin===origin?r.continue():r.abort()}catch{return r.abort()}});
 const page=await ctx.newPage(),pending=[];
 page.on("response",r=>{if(!r.ok()||!["script","stylesheet","image","font","media"].includes(r.request().resourceType()))return;pending.push((async()=>{try{const u=new URL(r.url());if(u.origin!==origin||u.search)return;const body=await r.body();if(body.length>12*1024*1024)return;const initiator=r.request().frame()?.url();assets.set(u.pathname,{path:u.pathname,type:r.request().resourceType(),bytes:body.length,digest:hash(body),frame:initiator?.startsWith(origin)?new URL(initiator).pathname:null});}catch{}})());});
 await page.addInitScript(()=>{
 const store={programs:[],uniforms:[],textures:[],draws:[],events:[],raf:0};window.__v41=store;
 const proto=WebGL2RenderingContext.prototype,ids=new WeakMap(),locs=new WeakMap(),ctxIds=new WeakMap();let next=0;
 const id=(map,v)=>{if(!v||typeof v!=="object")return null;if(!map.has(v))map.set(v,++next);return map.get(v);};
 const safe=v=>typeof v==="number"||typeof v==="boolean"?v:ArrayBuffer.isView(v)?Array.from(v).slice(0,16):Array.isArray(v)?v.slice(0,16):v&&typeof v==="object"?{type:v.constructor?.name||"object",width:v.width??v.videoWidth??null,height:v.height??v.videoHeight??null}:null;
 const wrap=(name,after)=>{const original=proto[name];if(typeof original!=="function")return;proto[name]=function(...args){const ret=original.apply(this,args);try{after(this,args,ret);}catch{}return ret;};};
 wrap("linkProgram",(gl,a)=>{if(!gl.getProgramParameter(a[0],gl.LINK_STATUS))return;const shaders=(gl.getAttachedShaders(a[0])||[]).map(s=>({type:gl.getShaderParameter(s,gl.SHADER_TYPE),source:gl.getShaderSource(s)}));store.programs.push({context:id(ctxIds,gl),program:id(ids,a[0]),shaders});});
 wrap("getUniformLocation",(gl,a,r)=>{if(r)locs.set(r,{name:a[1],program:id(ids,a[0])});});
 for(const n of ["uniform1f","uniform2f","uniform3f","uniform4f","uniform1i","uniform1fv","uniform2fv","uniform3fv","uniform4fv","uniformMatrix3fv","uniformMatrix4fv"])wrap(n,(gl,a)=>{if(store.uniforms.length<1500)store.uniforms.push({context:id(ctxIds,gl),method:n,location:locs.get(a[0])||null,args:a.slice(1).map(safe),at:performance.now()});});
 for(const n of ["createTexture","bindTexture","texImage2D","texSubImage2D","texParameteri","activeTexture","deleteTexture","pixelStorei"])wrap(n,(gl,a,r)=>{if(store.textures.length<400)store.textures.push({context:id(ctxIds,gl),method:n,args:a.map(safe),at:performance.now()});});
 for(const n of ["drawArrays","drawElements","viewport"])wrap(n,(gl,a)=>{if(store.draws.length<600)store.draws.push({context:id(ctxIds,gl),method:n,args:a.map(safe),at:performance.now()});});
 for(const name of ["themechange","visibilitychange","astro:page-load"])document.addEventListener(name,()=>store.events.push({name,at:performance.now()}));
 });
 await page.goto(origin+"/",{waitUntil:"domcontentloaded",timeout:25000});
 await page.locator("[data-paper-shader]").first().waitFor({state:"attached",timeout:10000}).catch(()=>{});
 await page.waitForTimeout(1200);
 const snapshot=()=>page.evaluate(()=>({log:window.__v41,canvases:[...document.querySelectorAll("canvas")].map(c=>({width:c.width,height:c.height,keys:[...c.attributes].map(a=>a.name)})),lenis:document.documentElement.className,scrollY:scrollY}));
 const initial=await snapshot();
 await page.mouse.wheel(0,Math.min(900,profile.height));await page.waitForTimeout(600);
 const afterScroll=await snapshot();
 await page.locator("[data-theme-toggle]").first().click({timeout:3000}).catch(()=>{});await page.waitForTimeout(400);
 const afterTheme=await snapshot();await Promise.allSettled(pending);
 const sanitize=s=>{s.log.programs=s.log.programs.map(p=>({...p,shaders:p.shaders.map(a=>({type:a.type,length:a.source?.length||0,digest:hash(a.source||""),inHeroLiteral:shaderNodes.some(x=>x===a.source),inHeroText:source.includes(a.source||"\0")}))}));return s;};
 profiles.push({profile,initial:sanitize(initial),afterScroll:sanitize(afterScroll),afterTheme:sanitize(afterTheme)});
 }catch(e){profiles.push({profile,error:e.name+": "+e.message.slice(0,160)});}finally{await ctx.close();}
 }
}finally{await browser.close();}
const row={url:hero,bytes:raw.length,sha256:digest,parseErrors:sf.parseDiagnostics.length,imports,versions,methods,strings,map:{status:mapResponse.status,valid:validMap},exactLiterals:{vertex:strings.some(x=>x.sha256===vertex),fragment:strings.some(x=>x.sha256===fragment)}};
fs.writeFileSync(dir+"/v41-heromark.json",JSON.stringify(row,null,2));
fs.writeFileSync(dir+"/v41-runtime-assets.json",JSON.stringify([...assets.values()],null,2));
fs.writeFileSync(dir+"/v41-paper-trace.json",JSON.stringify(profiles,null,2));
console.log("V41_HEROMARK "+JSON.stringify({...row,methods:methods.length,strings:strings.map(x=>({offset:x.offset,length:x.length,sha256:x.sha256}))}));
console.log("V41_ASSETS "+JSON.stringify([...assets.values()].filter(x=>x.type==="script")));
for(const p of profiles){if(p.error){console.log("V41_PAPER_TRACE "+JSON.stringify(p));continue;}const l=p.afterTheme.log;console.log("V41_PAPER_TRACE "+JSON.stringify({profile:p.profile,programs:l.programs,uniformWrites:l.uniforms.length,uniformNames:[...new Set(l.uniforms.map(x=>x.location?.name).filter(Boolean))],firstUniforms:l.uniforms.slice(0,45),textureCalls:l.textures.length,textureKinds:[...new Set(l.textures.map(x=>x.method))],draws:l.draws.length,initialDraws:p.initial.log.draws.length,afterScrollDraws:p.afterScroll.log.draws.length,classes:p.initial.lenis,scrollY:p.afterScroll.scrollY}));}
