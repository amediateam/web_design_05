import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser=await chromium.launch({headless:true});
const report={local:[],original:[],limitations:["original browser requests restricted to GET/HEAD and same origin","no purchases, downloads, auth or external calls","not pixel or animation curve parity"]};
const root=".recovery";fs.mkdirSync(root,{recursive:true});
const viewports=[{width:1440,height:900},{width:390,height:844}];
async function observe(page){
 return page.evaluate(()=>({theme:document.documentElement.className,storage:(()=>{try{return localStorage.getItem("theme")}catch{return null}})(),events:window.__themeEvents||0,faq:[...document.querySelectorAll("[data-faq]")].slice(0,2).map(x=>({tag:x.tagName,open:x.open??null,height:Math.round(x.getBoundingClientRect().height)})),sections:[...document.querySelectorAll("main section[id]")].map(x=>x.id),overflow:document.documentElement.scrollWidth>innerWidth}));
}
async function run(target,viewport,reduce){
 const local=target==="local",base=local?"http://localhost:3000":"https://dabbit.app";
 const context=await browser.newContext({viewport,colorScheme:"light",reducedMotion:reduce?"reduce":"no-preference",acceptDownloads:false});
 try{
  if(!local)await context.route("**/*",route=>{const req=route.request();try{const u=new URL(req.url());return ["GET","HEAD"].includes(req.method())&&u.origin===base?route.continue():route.abort()}catch{return route.abort()}});
  const p=await context.newPage(),errors=[];
  p.on("pageerror",e=>errors.push(e.name));
  await p.addInitScript(()=>{window.__themeEvents=0;document.addEventListener("themechange",()=>window.__themeEvents++)});
  const res=await p.goto(base+"/",{waitUntil:"domcontentloaded",timeout:30000});
  await p.locator("[data-theme-toggle]").first().waitFor({state:"visible",timeout:10000});
  await p.waitForTimeout(250);
  const initial=await observe(p);
  await p.locator("[data-theme-toggle]").first().click();await p.waitForTimeout(100);
  const afterTheme=await observe(p);
  await p.reload({waitUntil:"domcontentloaded"});await p.waitForTimeout(250);
  const afterReload=await observe(p);
  const summary=p.locator("[data-faq] summary").first();await summary.click();await p.waitForTimeout(550);
  const afterOpen=await observe(p);
  await summary.click();await p.waitForTimeout(500);
  const afterClose=await observe(p);
  const data={viewport,reduce,status:res?.status(),initial,afterTheme,afterReload,afterOpen,afterClose,errors};
  if(local){
   assert.equal(res?.status(),200);assert.equal(afterTheme.storage,"dark");assert.equal(afterTheme.events,1);assert.ok(afterReload.theme.split(/\s+/).includes("dark"));assert.equal(afterOpen.faq[0].open,true);assert.equal(afterClose.faq[0].open,false);assert.equal(initial.overflow,false);assert.equal(errors.length,0);assert.deepEqual(initial.sections.filter(x=>["features","figma","details","pricing","faq","closing"].includes(x)),["features","figma","details","pricing","faq","closing"]);
  }
  return data;
 }finally{await context.close()}
}
try{
 for(const v of viewports)for(const reduce of [false,true]){
   report.local.push(await run("local",v,reduce));
   try{report.original.push(await run("original",v,reduce))}catch(e){report.original.push({viewport:v,reduce,error:e.name+": "+e.message.slice(0,180)})}
 }
}finally{
 await browser.close();fs.writeFileSync(root+"/runtime-v2.json",JSON.stringify(report,null,2));
 console.log("V2_RUNTIME "+JSON.stringify({localPass:report.local.length,originalObserved:report.original.filter(x=>!x.error).length,originalErrors:report.original.filter(x=>x.error).length}));
 for(const x of report.original)console.log("V2_ORIGINAL "+JSON.stringify(x));
}
