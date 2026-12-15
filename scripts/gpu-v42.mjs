import fs from "node:fs";import crypto from "node:crypto";import {chromium} from "@playwright/test";
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});const rows=[];
try{for(const [width,height] of [[1440,900],[390,844]]){
 const ctx=await browser.newContext({viewport:{width,height},reducedMotion:"reduce",acceptDownloads:false});try{
 await ctx.route("**/*",r=>{const q=r.request();return ["GET","HEAD"].includes(q.method())&&new URL(q.url()).origin==="https://dabbit.app"?r.continue():r.abort()});
 const page=await ctx.newPage();await page.addInitScript(()=>{
 const log={uploads:[],pixels:[],draws:0};window.__v42=log;const proto=WebGL2RenderingContext.prototype;
 for(const name of ["texImage2D","texSubImage2D"]){const f=proto[name];proto[name]=function(...args){const result=f.apply(this,args);if(log.uploads.length<100)log.uploads.push({method:name,args:args.map(v=>typeof v==="number"?v:ArrayBuffer.isView(v)?{type:v.constructor.name,length:v.byteLength}:v?{type:v.constructor.name,width:v.width??null,height:v.height??null,src:v instanceof HTMLImageElement?new URL(v.currentSrc||v.src,location.href).pathname:null}:null)});return result;};}
 for(const name of ["drawArrays","drawElements"]){const f=proto[name];proto[name]=function(...args){const result=f.apply(this,args);log.draws++;if(log.pixels.length<20&&this.drawingBufferWidth>0&&this.drawingBufferHeight>0){const pixels=new Uint8Array(4);try{this.readPixels(Math.floor(this.drawingBufferWidth/2),Math.floor(this.drawingBufferHeight/2),1,1,this.RGBA,this.UNSIGNED_BYTE,pixels);log.pixels.push({width:this.drawingBufferWidth,height:this.drawingBufferHeight,rgba:[...pixels],method:name});}catch{}}return result;};}
 });await page.goto("https://dabbit.app/",{waitUntil:"domcontentloaded",timeout:25000});await page.waitForTimeout(1600);
 const data=await page.evaluate(()=>window.__v42);rows.push({width,height,...data});
 }finally{await ctx.close();}
}}finally{await browser.close();fs.mkdirSync(".recovery",{recursive:true});fs.writeFileSync(".recovery/v42-gpu.json",JSON.stringify(rows,null,2));}
console.log("V42_GPU "+JSON.stringify(rows.map(r=>({width:r.width,height:r.height,uploads:r.uploads.length,pixels:r.pixels.length,draws:r.draws,textureTypes:[...new Set(r.uploads.flatMap(u=>u.args.filter(v=>v&&typeof v==="object").map(v=>v.type)))]}))));
