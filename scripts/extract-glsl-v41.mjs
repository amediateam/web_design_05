import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import ts from "typescript";
const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const res=await fetch("https://dabbit.app/_astro/HeroMark.Yc5qrnLK.js",{redirect:"error",signal:AbortSignal.timeout(20000)});assert.equal(res.status,200);
const raw=Buffer.from(await res.arrayBuffer());assert.equal(hash(raw),"68de8f0fc46877a3c22d72e164517a96b911c64590c9ba538e19159d9223b4bd");
const sf=ts.createSourceFile("HeroMark.js",raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const wanted={vertex:{offset:133,literal:"d5452769f5dc08d3a378e77611f42343d78c7962fc7983d9508126dc1b8c65d2",runtime:"43b19ec60a37cafe3925046c9646eb03ec8d896f48fd68c895da03666f295dc6"},fragment:{offset:16468,literal:"d8db52fe5c9fa361ebb6364360a674ce4ee31df2deb0222bf12dd82e5384db7e",runtime:"9a1564ef9568cf581d41a69d791870c8d70f573603ceb8103fb7314d4d5438f7"}};
const result=[],pair={};
const captureDir=".recovery/paper-source";
for(const [name,w] of Object.entries(wanted)){
 let text;function walk(n){if(ts.isStringLiteralLike(n)&&n.getStart(sf)===w.offset)text=n.text;ts.forEachChild(n,walk);}walk(sf);
 assert.equal(typeof text,"string");assert.equal(hash(text),w.literal);
 const runtime=fs.readFileSync(captureDir+"/"+name+".glsl","utf8");assert.equal(hash(runtime),w.runtime);
 const candidates=[["identity",text],["trim",text.trim()],["slice-1",text.slice(1,-1)],["crlf-normalize",text.replace(/\r\n/g,"\n")],["remove-cr",text.replace(/\r/g,"")],["precision-upgrade",text.replace("precision mediump","precision highp")]];
 const matched=candidates.filter(([,v])=>hash(v)===w.runtime);
 let i=0,j=0;const edits=[];while(i<text.length||j<runtime.length){if(i<text.length&&j<runtime.length&&text[i]===runtime[j]){i++;j++;continue;}if(edits.length>=32)break;let found=false;for(let d=1;d<=8&&!found;d++){if(text.slice(i+d,i+d+16)===runtime.slice(j,j+16)){edits.push({offset:i,runtimeOffset:j,delete:[...text.slice(i,i+d)].map(c=>c.charCodeAt(0))});i+=d;found=true;}else if(text.slice(i,i+16)===runtime.slice(j+d,j+d+16)){edits.push({offset:i,runtimeOffset:j,insert:[...runtime.slice(j,j+d)].map(c=>c.charCodeAt(0))});j+=d;found=true;}}if(!found){edits.push({offset:i,runtimeOffset:j,replace:[text.charCodeAt(i),runtime.charCodeAt(j)]});i++;j++;}}result.push({name,offset:w.offset,literalLength:text.length,literalDigest:hash(text),matched:matched.map(([name])=>name),runtimeDigest:w.runtime,edits,completeComparison:i===text.length&&j===runtime.length});
 if(matched.length)pair[name]=matched[0][1];
}
fs.mkdirSync(".recovery",{recursive:true});fs.writeFileSync(".recovery/v41-glsl-source.json",JSON.stringify(result,null,2));
console.log("V41_GLSL_SOURCE "+JSON.stringify(result));
// Runtime fixtures are separately digest-verified above; static transform is a distinct gate.
console.log("V41_GLSL_TRANSFORM "+JSON.stringify({matched:Object.keys(pair).length,total:2}));

