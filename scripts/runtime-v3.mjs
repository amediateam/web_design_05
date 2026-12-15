import {chromium} from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser=await chromium.launch(), results=[];
try{
 for(const profile of [{width:1440,height:900,dpr:1},{width:390,height:844,dpr:2}]){
  const context=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:profile.dpr});
  try{
   const p=await context.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.name));
   await p.goto("http://localhost:3000/",{waitUntil:"networkidle"});
   const canvas=p.locator("[data-recovery-picker]");await canvas.scrollIntoViewIfNeeded();
   await p.waitForFunction(()=>{const c=document.querySelector("[data-recovery-picker]");return c&&c.getContext("2d").getImageData(0,0,1,1).data[3]===255;});
   const b=await canvas.boundingBox();assert.ok(b&&b.width>0&&b.height>0);
   const expected=await canvas.evaluate(c=>{const q=c.getContext("2d"),x=Math.floor(.5*c.width),y=Math.floor(.5*c.height),d=q.getImageData(x,y,1,1).data;return "#"+[...d.slice(0,3)].map(n=>n.toString(16).padStart(2,"0")).join("");});
   await p.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await p.mouse.down();await p.mouse.up();
   const actual=await p.locator("[data-pick-hex]").textContent();
   // Client coordinates may quantize at a subpixel boundary; verify channel tolerance.
   const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
   assert.ok(rgb(actual).every((v,i)=>Math.abs(v-rgb(expected)[i])<=5),actual+" vs "+expected);
   const before=actual;await canvas.focus();await p.keyboard.press("ArrowRight");
   const after=await p.locator("[data-pick-hex]").textContent();assert.notEqual(after,before);
   await p.locator('input[type="color"]').fill("#123456");assert.equal(await p.locator("[data-pick-hex]").textContent(),"#123456");
   assert.equal(errors.length,0);
   results.push({profile,pixelSample:actual,expected,keyboard:after,nativeInput:"#123456",errors:errors.length});
  }finally{await context.close()}
 }
}finally{await browser.close();fs.mkdirSync(".recovery",{recursive:true});fs.writeFileSync(".recovery/v3-local.json",JSON.stringify(results,null,2));console.log("V3_LOCAL "+JSON.stringify(results));}
