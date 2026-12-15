import {chromium} from "@playwright/test";
import fs from "node:fs";
const browser=await chromium.launch();
const output=[];
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const context=await browser.newContext({viewport,colorScheme:"light",acceptDownloads:false});
  await context.route("**/*",r=>{const q=r.request();try{return ["GET","HEAD"].includes(q.method())&&new URL(q.url()).origin==="https://dabbit.app"?r.continue():r.abort()}catch{return r.abort()}});
  try{
   const page=await context.newPage();
   await page.addInitScript(()=>{
    window.__v3={contexts:{},events:{},errors:0};
    const orig=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){window.__v3.contexts[type]=(window.__v3.contexts[type]||0)+1;return orig.call(this,type,...args)};
    for(const e of ["themechange","tierselect","tierchange"])document.addEventListener(e,()=>window.__v3.events[e]=(window.__v3.events[e]||0)+1);
   });
   await page.goto("https://dabbit.app/",{waitUntil:"domcontentloaded",timeout:25000});
   await page.waitForTimeout(900);
   const snapshot=()=>page.evaluate(()=>{
    const keys={};for(const e of document.querySelectorAll("*"))for(const a of e.attributes)if(a.name.startsWith("data-"))keys[a.name]=(keys[a.name]||0)+1;
    const box=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}};
    return {dataKeys:keys,canvases:[...document.querySelectorAll("canvas")].map(e=>({keys:[...e.attributes].map(a=>a.name),width:e.width,height:e.height,box:box(e)})),picks:[...document.querySelectorAll("[data-pick-hex],[data-pick-name]")].map(e=>({key:e.hasAttribute("data-pick-hex")?"hex":"name",text:e.textContent.trim().slice(0,80)})),theme:document.documentElement.className,contexts:window.__v3.contexts,events:window.__v3.events};
   });
   const initial=await snapshot();
   const canvas=page.locator("[data-scene-canvas]").first();
   let pointer=null;
   if(await canvas.count()){await canvas.scrollIntoViewIfNeeded();const b=await canvas.boundingBox();if(b&&b.width>20&&b.height>20){await page.mouse.move(b.x+b.width*.45,b.y+b.height*.45);await page.waitForTimeout(200);await page.mouse.move(b.x+b.width*.55,b.y+b.height*.55,{steps:5});await page.waitForTimeout(200);pointer=await snapshot();}}
   output.push({viewport,initial,pointer});
  }catch(e){output.push({viewport,error:e.name+": "+e.message.slice(0,200)})}finally{await context.close()}
 }
}finally{await browser.close();fs.mkdirSync(".recovery",{recursive:true});fs.writeFileSync(".recovery/v3-original.json",JSON.stringify(output,null,2));for(const x of output)console.log("V3_ORIGINAL "+JSON.stringify(x));}
