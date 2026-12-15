// WebGL2 program lifecycle adapter. Original GLSL is supplied by a verified local recovery fixture.
// No approximate shader, original image binding or uniform animation substituted.
export type ShaderPair={vertex:string;fragment:string};
export const PAPER_VERTEX_SHA256="43b19ec60a37cafe3925046c9646eb03ec8d896f48fd68c895da03666f295dc6";
export const PAPER_FRAGMENT_SHA256="9a1564ef9568cf581d41a69d791870c8d70f573603ceb8103fb7314d4d5438f7";
export function createPaperProgram(gl:WebGL2RenderingContext,source:ShaderPair){
 const shaders:WebGLShader[]=[];let program:WebGLProgram|null=null;
 try{
  for(const [type,text] of [[gl.VERTEX_SHADER,source.vertex],[gl.FRAGMENT_SHADER,source.fragment]] as const){
   const shader=gl.createShader(type);if(!shader)throw Error("createShader failed");
   shaders.push(shader);gl.shaderSource(shader,text);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error("Shader compile failed: "+(gl.getShaderInfoLog(shader)||"unknown"));
  }
  program=gl.createProgram();if(!program)throw Error("createProgram failed");
  shaders.forEach(s=>gl.attachShader(program!,s));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Shader link failed: "+(gl.getProgramInfoLog(program)||"unknown"));
  const uniforms=Array.from({length:gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS)},(_,i)=>gl.getActiveUniform(program!,i)).filter((x):x is WebGLActiveInfo=>!!x).map(x=>({name:x.name,size:x.size,type:x.type})).sort((a,b)=>a.name.localeCompare(b.name));
  const attributes=Array.from({length:gl.getProgramParameter(program,gl.ACTIVE_ATTRIBUTES)},(_,i)=>gl.getActiveAttrib(program!,i)).filter((x):x is WebGLActiveInfo=>!!x).map(x=>({name:x.name,size:x.size,type:x.type})).sort((a,b)=>a.name.localeCompare(b.name));
  const linked=program;for(const s of shaders){gl.detachShader(linked,s);gl.deleteShader(s);}shaders.length=0;
  let disposed=false;return {program:linked,uniforms,attributes,dispose(){if(!disposed){disposed=true;gl.deleteProgram(linked);}}};
 }catch(error){if(program)gl.deleteProgram(program);for(const s of shaders)gl.deleteShader(s);throw error;}
}
