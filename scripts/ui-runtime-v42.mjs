import fs from "node:fs";import assert from "node:assert/strict";import {chromium} from "@playwright/test";
const browser=await chromium.launch();const rows=[];
try{for(const [width,height] of [[1440,900],[390,844]]){
 const ctx=await browser.newContext({viewport:{width,height},reducedMotion:"reduce"});try{const p=await ctx.newPage(),external=[],errors=[];p.on("request",r=>{if(!r.url().startsWith("http://localhost:3000/")&&!r.url().startsWith("data:"))external.push(r.url());});p.on("pageerror",e=>errors.push(e.message));
 for(const route of ["/","/docs/getting-started","/changelog","/support"]){
 await p.goto("http://localhost:3000"+route,{waitUntil:"networkidle"});assert.equal(await p.locator("[data-recovered-page]").getAttribute("data-recovered-page"),route);
 const fixture=JSON.parse(fs.readFileSync(".recovery/ui-v42/"+(route==="/"?"index":route.slice(1).replaceAll("/","__"))+".json","utf8"));
 const expected=fixture.metrics;const observed=await p.evaluate(()=>({svg:document.querySelectorAll("[data-recovered-page] svg").length,details:document.querySelectorAll("[data-recovered-page] details").length,h1:document.querySelectorAll("[data-recovered-page] h1").length,main:document.querySelectorAll("[data-recovered-page] main").length,sections:document.querySelectorAll("[data-recovered-page] section").length}));
 assert.equal(observed.svg,expected.svg);assert.equal(observed.details,expected.details);assert.ok(observed.main>0);assert.ok(observed.h1>0);
 if(route==="/"){const summary=p.locator("[data-faq] summary").first();if(await summary.count()){await summary.scrollIntoViewIfNeeded();await summary.click();assert.equal(await summary.evaluate(e=>e.parentElement.open),true);await summary.click();assert.equal(await summary.evaluate(e=>e.parentElement.open),false);}}
 rows.push({route,width,height,observed,sourceDigest:fixture.sha256});
 }assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 }finally{await ctx.close();}
}}finally{await browser.close();fs.writeFileSync(".recovery/v42-ui-runtime.json",JSON.stringify(rows,null,2));}
console.log("V42_UI_RUNTIME "+JSON.stringify({profiles:2,routeChecks:rows.length}));
