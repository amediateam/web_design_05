import fs from "node:fs";
import assert from "node:assert/strict";
import {chromium} from "@playwright/test";
const browser=await chromium.launch();const rows=[];
try{for(const [width,height] of [[1440,900],[1024,768],[768,1024],[390,844]])for(const theme of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:"reduce"});
 try{const page=await context.newPage();await page.goto("http://localhost:3000/",{waitUntil:"domcontentloaded"});
 const actual=await page.evaluate(()=>Object.fromEntries(["body","h1","h2"].map(k=>{const s=getComputedStyle(document.querySelector(k));return [k,[s.fontSize,s.lineHeight,s.fontWeight,s.letterSpacing]];})));
 assert.deepEqual(actual.body.slice(0,3),["16px","24px","400"]);assert.deepEqual(actual.h1,["30px","36px","600","-0.75px"]);assert.deepEqual(actual.h2,["20px","28px","600","normal"]);rows.push({width,height,theme,actual});
 }finally{await context.close();}
}}finally{await browser.close();fs.mkdirSync(".recovery",{recursive:true});fs.writeFileSync(".recovery/v41-typography.json",JSON.stringify(rows,null,2));}
console.log("V41_TYPOGRAPHY "+JSON.stringify({profiles:rows.length,checks:rows.length*11}));
