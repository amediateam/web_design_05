import fs from "node:fs";import vm from "node:vm";import crypto from "node:crypto";import assert from "node:assert/strict";import ts from "typescript";import Matter from "matter-js";
import {spawnShape,recycleLeft} from "../src/features/picker/engine/matter-shapes";
const raw=fs.readFileSync(".recovery/ast-input/shapes.m0J_HT41.js");assert.equal(crypto.createHash("sha256").update(raw).digest("hex"),"ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7");
const sf=ts.createSourceFile("shapes.js",raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);const slices:Record<number,string>={};
function walk(n:ts.Node){if(ts.isVariableDeclaration(n)&&[86405,86436,86615].includes(n.getStart(sf)))slices[n.getStart(sf)]=n.getText(sf);ts.forEachChild(n,walk);}walk(sf);assert.equal(Object.keys(slices).length,3);
const ctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});ctx.Matter=Matter;
vm.runInContext("const t=Matter;let T=480,E=600,i='top',y=['#abc123','#ff00ff'],p=undefined,A=[],w;let randoms=[];Math.random=()=>randoms.shift()??.5;const "+[86405,86436,86615].map(o=>slices[o]).join(",")+";",ctx,{timeout:1000});
const describe=(s:any)=>({kind:s.kind,color:s.color,w:s.w,h:s.h,position:{...s.body.position},velocity:{...s.body.velocity},angle:s.body.angle,angularVelocity:s.body.angularVelocity,restitution:s.body.restitution,friction:s.body.friction,frictionAir:s.body.frictionAir,vertices:s.body.vertices.map((v:any)=>({x:v.x,y:v.y}))});
const results=[];
for(const side of ["top","left"])for(const choice of [.01,.349,.35,.59,.6,.799,.8,.99])for(const size of [.1,.5,.9]){
 const seq=[.2,size,.4,.3,choice,.4,.5,.6,.7,.8],world=Matter.Composite.create();ctx.input=JSON.stringify({side,seq});ctx.world=world;
 // Matter.js consumes its own random generator; only source Math.random is controlled.
 const ref=vm.runInContext("(()=>{const q=JSON.parse(input);i=q.side;randoms=q.seq.slice();w=world;A=[];N();return A[0]})()",ctx,{timeout:1000});
 const localWorld=Matter.Composite.create(),q=seq.slice(),local=spawnShape(localWorld,{width:480,height:600,colors:["#abc123","#ff00ff"],from:side},-80,()=>q.shift()??.5);
 assert.deepEqual(describe(local),describe(ref));results.push({side,choice,size,kind:local.kind});
}
fs.writeFileSync(".recovery/v42-matter-oracle.json",JSON.stringify({cases:results,scope:"shape spawn and left recycle, using same Matter library; not full animation parity"},null,2));console.log("V42_MATTER_ORACLE "+JSON.stringify({cases:results.length}));
