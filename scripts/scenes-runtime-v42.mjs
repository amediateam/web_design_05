import fs from "node:fs";import assert from "node:assert/strict";import {chromium} from "@playwright/test";
const browser=await chromium.launch();const rows=[];
try{for(const [width,height] of [[1440,900],[390,844]]){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:"reduce",hasTouch:width<500,isMobile:width<500});const p=await context.newPage();
 await p.goto("http://localhost:3000/",{waitUntil:"networkidle"});await p.waitForFunction(()=>document.querySelector("[data-scene-canvas]")?.dataset.recoveredShapes==="ready",null,{timeout:20000});
 const result=await p.evaluate(()=>[...document.querySelectorAll("[data-recovered-shapes]")].map(c=>({max:Number(c.dataset.recoveredMax),width:c.width,height:c.height,nonzero:[...c.getContext("2d").getImageData(0,0,c.width,c.height).data].some((v,i)=>i%4===3&&v>0)})));
 assert.ok(result.some(x=>x.max===90&&x.nonzero));assert.ok(result.some(x=>x.max===70));if(width>=500)assert.ok(result.some(x=>x.max===48));rows.push({width,height,scenes:result});await context.close();
}}finally{await browser.close();fs.writeFileSync(".recovery/v42-scenes-runtime.json",JSON.stringify(rows,null,2));}
console.log("V42_SCENES_RUNTIME "+JSON.stringify(rows));
