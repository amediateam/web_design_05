import fs from "node:fs";import vm from "node:vm";import crypto from "node:crypto";import assert from "node:assert/strict";import ts from "typescript";
import {lenisLerp,lenisDamp,pickerPower1InOut,buildHeroTimeline,heroTimelineDefaults,type HeroTimeline} from "../src/features/animation/original-motion";
const root=".recovery/ast-input";
function locked(prefix:string,digest:string){const f=fs.readdirSync(root).find(x=>x.startsWith(prefix))!;const raw=fs.readFileSync(root+"/"+f);assert.equal(crypto.createHash("sha256").update(raw).digest("hex"),digest);return ts.createSourceFile(f,raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);}
const lenis=locked("BaseLayout.","c83205faf655f8acd5d30570ffa90ce07d21aeb31efb1416fb4175ffde8f1672");
const hero=locked("Hero.","4ff4cefa4074482f66c35a9177da2fcedead54ac0a048de691a5780b44926c82");
const gsap=locked("gsap.","f30afe8d590dd610d27a820b0a1f02833d13deb4668e09a00fbf50cbf693bb43");
const lx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
const funcs=lenis.statements.filter(s=>ts.isFunctionDeclaration(s)&&[66,102].includes(s.getStart(lenis))).map(s=>s.getText(lenis));assert.equal(funcs.length,2);vm.runInContext(funcs.join(";"),lx,{timeout:1000});let math=0;
for(const start of [-10,0,20])for(const end of [-2,0,40])for(const t of [0,.1,.5,1]){lx.input=[start,end,t,.016];assert.equal(lenisLerp(start,end,t),vm.runInContext("n(...input.slice(0,3))",lx,{timeout:1000}));assert.equal(lenisDamp(start,end,t,.016),vm.runInContext("r(...input)",lx,{timeout:1000}));math+=2;}
let chain:ts.CallExpression|undefined,defaults:ts.Expression|undefined;
function walk(n:ts.Node){if(ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)){if(n.getStart(hero)===294&&n.expression.name.text==="from"&&(!chain||n.end>chain.end))chain=n;if(n.getStart(hero)===244&&n.expression.name.text==="timeline")defaults=n.arguments[0];}ts.forEachChild(n,walk);}walk(hero);assert.ok(chain&&defaults);
const hx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
const trace=JSON.parse(vm.runInContext("const calls=[];const n=x=>x;const r={from(...a){calls.push(a);return this;}};"+chain.getText(hero)+";JSON.stringify({calls,defaults:"+defaults.getText(hero)+"})",hx,{timeout:1000}));
const calls:unknown[][]=[];const timeline:HeroTimeline={from(...args){calls.push(args);return this;}};buildHeroTimeline(timeline,n=>n);
assert.deepEqual({calls,defaults:{defaults:heroTimelineDefaults}},trace);
const gx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
const js=ts.transpileModule(gsap.text,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
vm.runInContext("const exports={};const setTimeout=()=>0,clearTimeout=()=>{};"+js+";const ease=exports.t.parseEase('power1.inOut');",gx,{timeout:3000});
let easing=0;for(let i=0;i<=100;i++){const t=i/100;gx.input=t;const ref=vm.runInContext("ease(input)",gx,{timeout:1000});assert.ok(Math.abs(pickerPower1InOut(t)-ref)<=1e-14);easing++;}
const out={lenisMath:math,heroTimelineSteps:calls.length,gsapEase:easing,scope:"Lenis helper functions, Hero timeline calls and GSAP power1.inOut samples; not entire runtime lifecycle"};
fs.writeFileSync(".recovery/v41-motion-oracle.json",JSON.stringify(out,null,2));console.log("V41_MOTION_ORACLE "+JSON.stringify(out));
