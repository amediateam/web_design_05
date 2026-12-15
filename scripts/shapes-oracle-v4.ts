import fs from "node:fs";
import crypto from "node:crypto";
import vm from "node:vm";
import assert from "node:assert/strict";
import ts from "typescript";
import {shapeBoundary,type Bounds} from "../src/features/picker/engine/shape-boundary";
import {shapeRgbToHex} from "../src/features/picker/engine/original-color";
const raw=fs.readFileSync(".recovery/ast-input/shapes.m0J_HT41.js"),digest=crypto.createHash("sha256").update(raw).digest("hex");
assert.equal(digest,"ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7");
const ast=ts.createSourceFile("shapes.js",raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
let boundary="",hex="";
for(const s of ast.statements){if(ts.isFunctionDeclaration(s)&&s.name?.text==="i"&&s.getStart()===83756)boundary=s.getText(ast);
 if(ts.isVariableStatement(s))for(const d of s.declarationList.declarations)if(ts.isIdentifier(d.name)&&d.name.text==="a"&&d.getStart()===84390)hex=d.getText(ast);}
assert.ok(boundary&&hex,"locked export offsets");
const ctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
vm.runInContext('const t={Bodies:{circle:(x,y,radius,options)=>({x,y,radius,options})}};'+boundary+';const '+hex+';this.boundary=i;this.hex=a;',ctx,{timeout:1000});
const results=[];
for(const size of [8,16,31,48])for(const step of [3,8,12])for(const pattern of ["empty","full","checker","ring","threshold"]){
 const width=size,height=size+3,alpha=new Uint8Array(width*height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)alpha[y*width+x]=pattern==="empty"?0:pattern==="full"?255:pattern==="checker"?((x+y)%2?255:0):pattern==="ring"?(x===0||y===0||x===width-1||y===height-1?255:0):((x+y)%2?127:128);
 const bounds:Bounds={x:-13,y:7,w:width/1.5,h:height/1.25};
 const data=new Uint8ClampedArray(width*height*4);for(let i=0;i<alpha.length;i++)data[i*4+3]=alpha[i];
 const canvas={width,height,getContext:()=>({getImageData:()=>({data})})} as unknown as HTMLCanvasElement;
 ctx.input=JSON.stringify({width,height,alpha:[...alpha],bounds,step});
 const ref=JSON.parse(vm.runInContext('(()=>{const q=JSON.parse(input),data=new Uint8ClampedArray(q.width*q.height*4);q.alpha.forEach((v,i)=>data[4*i+3]=v);return JSON.stringify(boundary({width:q.width,height:q.height,getContext:()=>({getImageData:()=>({data})})},q.bounds,q.step));})()',ctx,{timeout:1000}));
 const actual=shapeBoundary(canvas,bounds,step);assert.deepEqual(actual,ref);results.push({size,step,pattern,circles:actual.length});
}
let rgbCases=0;
for(const r of [0,1,15,16,127,128,254,255])for(const g of [0,1,15,16,127,128,254,255])for(const b of [0,1,15,16,127,128,254,255]){
 ctx.input=JSON.stringify({r,g,b});assert.equal(shapeRgbToHex({r,g,b}),vm.runInContext("hex(JSON.parse(input))",ctx,{timeout:1000}));rgbCases++;
}
fs.writeFileSync(".recovery/v4-shapes-oracle.json",JSON.stringify({digest,boundaryCases:results,rgbCases,scope:"boundary circle descriptors and RGB byte formatting; not physics or whole Shapes engine"},null,2));
console.log("V4_SHAPES_ORACLE "+JSON.stringify({digest,boundaryCases:results.length,rgbCases,passed:results.length+rgbCases}));
