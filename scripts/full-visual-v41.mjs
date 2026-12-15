import fs from "node:fs";
import {chromium} from "@playwright/test";
import {PNG} from "pngjs";
import pixelmatch from "pixelmatch";
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const rows=[],geometry=[];
const profiles=[{width:1440,height:900,theme:"light"},{width:768,height:1024,theme:"light"},{width:390,height:844,theme:"light"},{width:390,height:844,theme:"dark"}];
const routes=["/","/docs/getting-started","/changelog","/support"];
async function capture(base,route,p){
 const ctx=await browser.newContext({viewport:{width:p.width,height:p.height},deviceScaleFactor:1,colorScheme:p.theme,reducedMotion:"reduce",acceptDownloads:false});
 try{await ctx.route("**/*",r=>{const q=r.request();try{return ["GET","HEAD"].includes(q.method())&&new URL(q.url()).origin===base?r.continue():r.abort()}catch{return r.abort()}});
 const page=await ctx.newPage();const res=await page.goto(base+route,{waitUntil:"domcontentloaded",timeout:25000});if(res?.status()!==200)throw Error("HTTP "+res?.status());
 await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2000))]));
 await page.waitForTimeout(400);
 const style=await page.evaluate(()=>Object.fromEntries(["body","h1","h2","[data-hero]","#features","#figma","#details","#pricing","#faq","#closing"].flatMap(s=>{const e=document.querySelector(s);if(!e)return [];const r=e.getBoundingClientRect(),c=getComputedStyle(e);return [[s,{x:r.x,y:r.y,width:r.width,height:r.height,fontSize:c.fontSize,lineHeight:c.lineHeight,fontWeight:c.fontWeight,fontFamily:c.fontFamily,letterSpacing:c.letterSpacing,gridTemplateColumns:c.gridTemplateColumns}]]})));
 const png=PNG.sync.read(await page.screenshot({fullPage:true,animations:"disabled",scale:"css",timeout:20000}));return {png,style};
 }finally{await ctx.close()}
}
try{for(const p of profiles)for(const route of routes){try{
 const a=await capture("https://dabbit.app",route,p),b=await capture("http://localhost:3000",route,p);
 // Compare common rectangle and explicitly count uncovered pixels as different.
 const w=Math.min(a.png.width,b.png.width),h=Math.min(a.png.height,b.png.height);
 const aa=Buffer.alloc(w*h*4),bb=Buffer.alloc(w*h*4);
 for(let y=0;y<h;y++){a.png.data.copy(aa,y*w*4,y*a.png.width*4,(y*a.png.width+w)*4);b.png.data.copy(bb,y*w*4,y*b.png.width*4,(y*b.png.width+w)*4);}
 const changed=pixelmatch(aa,bb,null,w,h,{threshold:.1,includeAA:true});
 const total=a.png.width*a.png.height+b.png.width*b.png.height-w*h,uncovered=total-w*h;
 const row={route,profile:p,original:{width:a.png.width,height:a.png.height},local:{width:b.png.width,height:b.png.height},overlapPixels:w*h,changed,uncovered,total,ratio:(changed+uncovered)/total};
 rows.push(row);geometry.push({route,profile:p,original:a.style,local:b.style});console.log("V41_FULL_DIFF "+JSON.stringify(row));
 }catch(e){rows.push({route,profile:p,error:e.name+": "+e.message.slice(0,160)});}}
}finally{await browser.close();fs.mkdirSync(".recovery",{recursive:true});fs.writeFileSync(".recovery/v41-full-diff.json",JSON.stringify(rows,null,2));fs.writeFileSync(".recovery/v41-geometry.json",JSON.stringify(geometry,null,2));}
const ok=rows.filter(x=>!x.error);console.log("V41_FULL_SUMMARY "+JSON.stringify({pairs:ok.length,failures:rows.length-ok.length,min:Math.min(...ok.map(x=>x.ratio)),max:Math.max(...ok.map(x=>x.ratio))}));if(ok.length!==profiles.length*routes.length)throw Error("Incomplete full page audit");
