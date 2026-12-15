import fs from "node:fs";import assert from "node:assert/strict";import {chromium} from "@playwright/test";
const browser=await chromium.launch();const rows=[];
try{
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});const p=await context.newPage();
 await p.goto("http://localhost:3000/docs/getting-started",{waitUntil:"networkidle"});
 const doc=p.locator('select[aria-label="Documentation page"]');assert.equal(await doc.count(),1);
 const values=await doc.locator("option").evaluateAll(es=>es.map(e=>e.value));const next=values.find(x=>x!=="/docs/getting-started");assert.ok(next);
 await doc.selectOption(next);await p.waitForURL("**"+next);rows.push({kind:"DocsSelect",next,options:values.length});
 await p.goto("http://localhost:3000/",{waitUntil:"networkidle"});const buy=p.locator('select[aria-label="How many Macs"]');assert.equal(await buy.count(),1);
 const options=await buy.locator("option").evaluateAll(es=>es.map(e=>e.value)),initial=await buy.inputValue(),other=options.find(x=>x!==initial);assert.ok(other);
 await p.evaluate(()=>{window.__tiers=[];for(const name of ["tierselect","tierchange"])document.addEventListener(name,e=>window.__tiers.push({name,macs:e.detail.macs}));});
 await buy.selectOption(other);const events=await p.evaluate(()=>window.__tiers);assert.deepEqual(events,[{name:"tierselect",macs:Number(other)},{name:"tierchange",macs:Number(other)}]);
 const links=await p.locator('[data-recovered-island="BuyGroup"] a').evaluateAll(es=>es.map(e=>e.getAttribute("href")));assert.ok(links.every(x=>x===null));rows.push({kind:"BuyGroup",options:options.length,events,checkoutDisabled:true});
 await context.close();
}finally{await browser.close();fs.writeFileSync(".recovery/v42-island-runtime.json",JSON.stringify(rows,null,2));}
console.log("V42_ISLAND_RUNTIME "+JSON.stringify(rows));
