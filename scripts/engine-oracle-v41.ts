import fs from "node:fs";
import vm from "node:vm";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import ts from "typescript";
import {loupeDpr,loupeBackingSize,loupeGridSize,loupeScaleBucket,loupeSourceRect,loupeReadColor,loupeDrawSource} from "../src/features/picker/engine/loupe-math";
import {smoothPickerScroll,pickerWaypoint} from "../src/features/picker/engine/picker-scroll";
import {lenisClamp,lenisExpo} from "../src/features/animation/original-motion";
import {shapeWalls,cappedPhysicsDelta} from "../src/features/picker/engine/shape-walls";
const root=".recovery/ast-input";
function locked(prefix:string,digest:string){const name=fs.readdirSync(root).find(f=>f.startsWith(prefix))!;const raw=fs.readFileSync(root+"/"+name);assert.equal(crypto.createHash("sha256").update(raw).digest("hex"),digest);return ts.createSourceFile(name,raw.toString("utf8"),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);}
function nodeAt(sf:ts.SourceFile,offset:number){let result:ts.Node|undefined;function walk(n:ts.Node){if(n.getStart(sf)===offset&&(ts.isVariableDeclaration(n)||ts.isFunctionDeclaration(n)))result=n;ts.forEachChild(n,walk);}walk(sf);assert.ok(result,"offset "+offset);return result.getText(sf);}
const loupe=locked("loupe.","6d0868e4d8ed27d0f1af3c844eca0114f2a43ee10ca68cb60e13d1757535d007"),picker=locked("PickerStill.","9aff6e48f97807aba28f95b0d702b58df65a2658a20b660b2fd519e32744d82c"),layout=locked("BaseLayout.","c83205faf655f8acd5d30570ffa90ce07d21aeb31efb1416fb4175ffde8f1672"),shapes=locked("shapes.","ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7");
const ctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
const fixture="let devicePixelRatio=1,g=1,_=1,f=1,base=9;const p=()=>base;const c={width:0,height:0,offsetWidth:0,offsetHeight:0,getBoundingClientRect:()=>rect};let rect={width:10,height:10};let calls=[],pixel=[0,0,0,0];const x={background:{r:12,g:34,b:56}},m={imageSmoothingEnabled:true,drawImage:(...args)=>calls.push(args.slice(1))},O={clearRect(){},drawImage(){},getImageData:()=>({data:pixel})};";
vm.runInContext(fixture+"const "+[428,476,695,732,1470,1667].map(o=>nodeAt(loupe,o)).join(",")+";",ctx,{timeout:1000});
const counts:Record<string,number>={};
function check(group:string,actual:unknown,code:string,input:unknown){ctx.input=JSON.stringify(input);const expected=JSON.parse(vm.runInContext("JSON.stringify((()=>{const q=JSON.parse(input);"+code+"})())",ctx,{timeout:1000}));assert.deepEqual(actual,expected);counts[group]=(counts[group]||0)+1;}
for(const dpr of [0,1,1.25,2,3,4])check("loupeDpr",loupeDpr(dpr),"devicePixelRatio=q;return h();",dpr);
for(const base of [1,3,9,17])for(const ratio of [.25,.5,1,1.25,2,3])check("loupeGrid",loupeGridSize(base,ratio),"base=q.base;return y(q.ratio);",{base,ratio});
for(const scale of [.01,.25,.26,.5,.75,.99,1,1.01,2.7])check("loupeScaleBucket",loupeScaleBucket(scale),"_=-1;b(q);return _;",scale);
for(const dpr of [1,2])for(const scale of [.25,1,2,3])for(const [width,height] of [[100,120],[440,440],[900,1800]])check("loupeBacking",loupeBackingSize(width,height,{width,height},dpr,scale),"g=q.dpr;_=q.scale;c.offsetWidth=q.width;c.offsetHeight=q.height;rect={width:q.width,height:q.height};v();return {width:c.width,height:c.height};",{width,height,dpr,scale});
for(const width of [100,200,440])for(const base of [3,9,17])for(const [cx,cy] of [[0,0],[22.5,34.5],[110,150]]){
 const rect={width:100,left:10,top:20},source={width} as HTMLCanvasElement;
 let draw:unknown[]=[];const mock={imageSmoothingEnabled:true,drawImage:(_s:unknown,...args:unknown[])=>{draw=args;}} as unknown as CanvasRenderingContext2D;
 const result=loupeDrawSource(mock,source,rect,cx,cy,base,440,360);
 check("loupeSource",{result,draw,smoothing:mock.imageSmoothingEnabled},"base=q.base;c.width=440;c.height=360;calls=[];m.imageSmoothingEnabled=true;const result=j({width:q.width},q.rect,q.cx,q.cy);return {result,draw:calls[0],smoothing:m.imageSmoothingEnabled};",{width,base,rect,cx,cy});
 const crop=loupeSourceRect(width,rect,cx,cy,base);assert.equal(crop.cx,result.cx);
}
for(const alpha of [0,1,8,9,127,255]){const bg={r:12,g:34,b:56},data=[10,20,30,alpha],mock={clearRect(){},drawImage(){},getImageData:()=>({data})} as unknown as CanvasRenderingContext2D;check("loupeAlpha",loupeReadColor(mock,{} as HTMLCanvasElement,0,0,bg),"pixel=q;return k({},0,0);",data);}
const pctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
vm.runInContext("let u=0,scrollY=0,r=[],o={x:0,y:0,hold:0},calls=[];const $={},In={x:0,y:0},Nn={};const Ln=e=>e;const d=x=>x*x;const e={set:(el,props)=>calls.push(props)};const Rn={setScale:s=>calls.push(s)};const "+nodeAt(picker,44773)+";",pctx,{timeout:1000});
for(const previous of [0,80,120])for(const scroll of [0,.05,50,120,200,350])for(const hold of [0,.5,1]){
 const points=[{s:0,scale:1,x:0,y:10},{s:100,scale:2,x:50,y:90},{s:300,scale:.5,x:200,y:250}],h={x:22,y:33,hold};
 const smoothed=smoothPickerScroll(previous,scroll),w=pickerWaypoint(points,smoothed,x=>x*x,h)!;
 pctx.input=JSON.stringify({previous,scroll,points,h});
 const ref=JSON.parse(vm.runInContext("(()=>{const q=JSON.parse(input);u=q.previous;scrollY=q.scroll;r=q.points.map(p=>({...p,el:{x:p.x,y:p.y}}));o=q.h;calls=[];f();return JSON.stringify({u,calls},(_k,v)=>Object.is(v,-0)?"__negative_zero__":v);})()",pctx,{timeout:1000}));
 assert.deepEqual(JSON.parse(JSON.stringify({u:smoothed,calls:[{x:w.x,y:w.y,scale:w.scale},w.scale,{scale:w.inverseScale,y:w.labelY}]},(_k,v)=>Object.is(v,-0)?"__negative_zero__":v)),ref);counts.pickerWaypoint=(counts.pickerWaypoint||0)+1;
}
const lc=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
vm.runInContext(nodeAt(layout,15)+";const "+nodeAt(layout,4541)+";",lc,{timeout:1000});
for(const v of [-2,0,.01,.2,.5,1,2]){lc.input=v;assert.equal(lenisExpo(v),vm.runInContext("p(input)",lc,{timeout:1000}));assert.equal(lenisClamp(0,1,v),vm.runInContext("t(0,1,input)",lc,{timeout:1000}));counts.lenisMath=(counts.lenisMath||0)+2;}
const sc=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
vm.runInContext("let T=0,E=0,h=1,D=[],w={},A=[],i='left',rect={width:10,height:10},e={getBoundingClientRect:()=>rect},g={setTransform(){}},f=()=>[];const t={Composite:{remove(){},add(){}},Bodies:{rectangle:(x,y,width,height,options)=>({x,y,width,height,options})},Sleeping:{set(){}}};const "+nodeAt(shapes,85817)+";",sc,{timeout:1000});
for(const side of ["left","right"])for(const [width,height] of [[390,844],[768,1024],[1440,900]]){sc.input=JSON.stringify({side,width,height});const ref=JSON.parse(vm.runInContext("(()=>{const q=JSON.parse(input);i=q.side;rect={width:q.width,height:q.height};O();return JSON.stringify(D);})()",sc,{timeout:1000}));assert.deepEqual(shapeWalls(width,height,side),ref);counts.shapeWalls=(counts.shapeWalls||0)+1;}
assert.equal(cappedPhysicsDelta(100,0),1000/30);
const total=Object.values(counts).reduce((a,b)=>a+b,0);fs.writeFileSync(".recovery/v41-engine-oracle.json",JSON.stringify({counts,total,scope:"exact helper outputs with controlled dependency fixtures; no full engine parity"},null,2));console.log("V41_ENGINE_ORACLE "+JSON.stringify({counts,total}));
