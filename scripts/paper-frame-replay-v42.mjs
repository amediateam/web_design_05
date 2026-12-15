import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import ts from "typescript";
import {chromium} from "@playwright/test";
const root=".recovery",hash=x=>crypto.createHash("sha256").update(x).digest("hex");
const pair={vertex:fs.readFileSync(root+"/paper-source/vertex.glsl","utf8"),fragment:fs.readFileSync(root+"/paper-source/fragment.glsl","utf8")};
assert.equal(hash(pair.vertex),"43b19ec60a37cafe3925046c9646eb03ec8d896f48fd68c895da03666f295dc6");
assert.equal(hash(pair.fragment),"9a1564ef9568cf581d41a69d791870c8d70f573603ceb8103fb7314d4d5438f7");
const code=ts.transpileModule(fs.readFileSync("src/features/paper/engine/paper-program.ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const browser=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const evidence=[];
try{
 const ctx=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce"});
 await ctx.route("**/*",r=>{const q=r.request();return ["GET","HEAD"].includes(q.method())&&new URL(q.url()).origin==="https://dabbit.app"?r.continue():r.abort()});
 const page=await ctx.newPage();
 await page.addInitScript(()=>{
  const proto=WebGL2RenderingContext.prototype,states=new WeakMap();window.__paperFrames=[];
  const state=gl=>{let s=states.get(gl);if(!s){s={buffers:new WeakMap(),images:new WeakMap(),params:new WeakMap()};states.set(gl,s);}return s;};
  const wrap=(name,after)=>{const original=proto[name];proto[name]=function(...args){const result=original.apply(this,args);try{after(this,args);}catch{}return result;};};
  wrap("bufferData",(gl,a)=>{const b=gl.getParameter(gl.ARRAY_BUFFER_BINDING);if(a[0]===gl.ARRAY_BUFFER&&b&&ArrayBuffer.isView(a[1])&&a[1].byteLength<100000)state(gl).buffers.set(b,{type:a[1].constructor.name,values:Array.from(a[1]),usage:a[2]});});
  wrap("texParameteri",(gl,a)=>{const t=gl.getParameter(gl.TEXTURE_BINDING_2D);if(t&&a[0]===gl.TEXTURE_2D){const s=state(gl);let params=s.params.get(t);if(!params){params={};s.params.set(t,params);}params[a[1]]=a[2];}});
  wrap("texImage2D",(gl,a)=>{const t=gl.getParameter(gl.TEXTURE_BINDING_2D),im=a[5];if(!t||a.length!==6||!(im instanceof HTMLImageElement)||!im.naturalWidth||im.naturalWidth*im.naturalHeight>4000000)return;
   let src=im.currentSrc||im.src,sourceKind="original-data-url";
   if(!/^data:image\/(?:png|jpeg|webp);base64,/i.test(src)){const c=document.createElement("canvas");c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext("2d").drawImage(im,0,0);src=c.toDataURL("image/png");sourceKind="canvas-encoded";}
   state(gl).images.set(t,{src,sourceKind,width:im.naturalWidth,height:im.naturalHeight,args:a.slice(0,5),unpack:[gl.getParameter(gl.UNPACK_ALIGNMENT),gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL),gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL),gl.getParameter(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL)]});
  });
  wrap("drawArrays",(gl,a)=>{
   if(window.__paperFrames.length>=3||!gl.drawingBufferWidth||!gl.drawingBufferHeight||gl.drawingBufferWidth*gl.drawingBufferHeight>1000000)return;
   const p=gl.getParameter(gl.CURRENT_PROGRAM);if(!p)return;
   const tex=gl.getParameter(gl.TEXTURE_BINDING_2D),s=state(gl),image=s.images.get(tex);if(!image)return;
   const uniforms=[];for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const u=gl.getActiveUniform(p,i);let v=gl.getUniform(p,gl.getUniformLocation(p,u.name));if(ArrayBuffer.isView(v))v=Array.from(v);uniforms.push({name:u.name,type:u.type,value:v});}
   if(!uniforms.some(x=>x.name==="u_colorTint")||!uniforms.some(x=>x.name==="u_time"))return;
   const attrs=[];for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_ATTRIBUTES);i++){const u=gl.getActiveAttrib(p,i),loc=gl.getAttribLocation(p,u.name),b=gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),buffer=s.buffers.get(b);if(!buffer)return;
    attrs.push({name:u.name,size:gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_SIZE),type:gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_TYPE),normalized:gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_NORMALIZED),stride:gl.getVertexAttrib(loc,gl.VERTEX_ATTRIB_ARRAY_STRIDE),offset:gl.getVertexAttribOffset(loc,gl.VERTEX_ATTRIB_ARRAY_POINTER),buffer});
   }
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   const pack=bytes=>{let text="";for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(text);};
   window.__paperFrames.push({w,h,image,params:s.params.get(tex)||{},uniforms,attrs,draw:a,viewport:Array.from(gl.getParameter(gl.VIEWPORT)),clear:Array.from(gl.getParameter(gl.COLOR_CLEAR_VALUE)),blend:gl.isEnabled(gl.BLEND),blendParams:[gl.getParameter(gl.BLEND_SRC_RGB),gl.getParameter(gl.BLEND_DST_RGB),gl.getParameter(gl.BLEND_SRC_ALPHA),gl.getParameter(gl.BLEND_DST_ALPHA),gl.getParameter(gl.BLEND_EQUATION_RGB),gl.getParameter(gl.BLEND_EQUATION_ALPHA)],context:gl.getContextAttributes(),pixels:pack(pixels)});
  });
 });
 try{
 await page.goto("https://dabbit.app/",{waitUntil:"domcontentloaded",timeout:25000});
 await page.waitForFunction(()=>window.__paperFrames.length>0,null,{timeout:12000}).catch(()=>{});
 const frames=await page.evaluate(()=>window.__paperFrames);
 const replay=await browser.newContext();await replay.route("**/*",r=>r.abort());
 try{const rp=await replay.newPage();await rp.setContent("<html><body></body></html>");
 for(const frame of frames){
  const actual=await rp.evaluate(async({pair,code,frame})=>{
   const canvas=document.createElement("canvas");canvas.width=frame.w;canvas.height=frame.h;
   const gl=canvas.getContext("webgl2",{alpha:frame.context.alpha,premultipliedAlpha:frame.context.premultipliedAlpha,antialias:frame.context.antialias,preserveDrawingBuffer:true});
   if(!gl)throw Error("WebGL2 unavailable");const lib=new Function("const exports={};"+code+";return exports;")(),program=lib.createPaperProgram(gl,pair);gl.useProgram(program.program);
   const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
   const [align,flip,pre,conversion]=frame.image.unpack;gl.pixelStorei(gl.UNPACK_ALIGNMENT,align);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,flip);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,pre);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,conversion);
   const image=new Image();image.src=frame.image.src;await image.decode();
   gl.texImage2D(...frame.image.args,image);
   for(const [p,v] of Object.entries(frame.params))gl.texParameteri(gl.TEXTURE_2D,Number(p),v);
   const buffers=[];for(const a of frame.attrs){const b=gl.createBuffer();buffers.push(b);gl.bindBuffer(gl.ARRAY_BUFFER,b);const T=({Float32Array,Uint8Array,Int16Array,Uint16Array,Int32Array,Uint32Array})[a.buffer.type];if(!T)throw Error("Unsupported vertex type");gl.bufferData(gl.ARRAY_BUFFER,new T(a.buffer.values),a.buffer.usage);const loc=gl.getAttribLocation(program.program,a.name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,a.size,a.type,a.normalized,a.stride,a.offset);}
   for(const u of frame.uniforms){const loc=gl.getUniformLocation(program.program,u.name),v=u.value;
    if(u.type===gl.FLOAT)gl.uniform1f(loc,v);else if(u.type===gl.FLOAT_VEC2)gl.uniform2fv(loc,v);else if(u.type===gl.FLOAT_VEC3)gl.uniform3fv(loc,v);else if(u.type===gl.FLOAT_VEC4)gl.uniform4fv(loc,v);else if(u.type===gl.BOOL||u.type===gl.INT||u.type===gl.SAMPLER_2D)gl.uniform1i(loc,Number(v));else throw Error("Unhandled uniform type "+u.type);
   }
   gl.viewport(...frame.viewport);gl.clearColor(...frame.clear);gl.clear(gl.COLOR_BUFFER_BIT);
   if(frame.blend){gl.enable(gl.BLEND);gl.blendFuncSeparate(...frame.blendParams.slice(0,4));gl.blendEquationSeparate(...frame.blendParams.slice(4));}
   gl.drawArrays(...frame.draw);const pixels=new Uint8Array(frame.w*frame.h*4);gl.readPixels(0,0,frame.w,frame.h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   const ref=Uint8Array.from(atob(frame.pixels),c=>c.charCodeAt(0));let exact=0,within1=0,maxDelta=0;
   for(let i=0;i<pixels.length;i+=4){let m=0;for(let j=0;j<4;j++)m=Math.max(m,Math.abs(pixels[i+j]-ref[i+j]));maxDelta=Math.max(maxDelta,m);if(m===0)exact++;if(m<=1)within1++;}
   const error=gl.getError();for(const b of buffers)gl.deleteBuffer(b);gl.deleteTexture(texture);program.dispose();return {exact,within1,maxDelta,total:frame.w*frame.h,error};
  },{pair,code,frame});
  evidence.push({width:frame.w,height:frame.h,texture:{width:frame.image.width,height:frame.image.height,kind:frame.image.sourceKind,sourceDigest:hash(frame.image.src)},attributes:frame.attrs.map(a=>({name:a.name,size:a.size,bufferLength:a.buffer.values.length})),uniformCount:frame.uniforms.length,draw:frame.draw,actual,status:actual.error===0&&actual.exact===actual.total?"PASS":"HOLD"});
 }
 }finally{await replay.close();}
 }finally{await ctx.close();}
}finally{await browser.close();fs.writeFileSync(root+"/v42-paper-frame.json",JSON.stringify(evidence,null,2));}
console.log("V42_FRAME_REPLAY "+JSON.stringify({frames:evidence.length,exact:evidence.filter(x=>x.status==="PASS").length,evidence}));
