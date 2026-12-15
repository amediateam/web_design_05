// HeroMark runtime trace 49480703965: initial material defaults, observed in all 3 profiles.
// Texture content, time, actual resolution and effective DPR are runtime inputs, not constants.
export const HERO_PAPER_INITIAL = {
  "u_colorBack": [
    1,
    1,
    1,
    0
  ],
  "u_colorTint": [
    1,
    1,
    1,
    1
  ],
  "u_contour": 0.35,
  "u_distortion": 0.06,
  "u_softness": 0.12,
  "u_repetition": 2,
  "u_shiftRed": 0.25,
  "u_shiftBlue": 0.25,
  "u_angle": 70,
  "u_isImage": 1,
  "u_shape": 3,
  "u_fit": 1,
  "u_scale": 1,
  "u_rotation": 0,
  "u_offsetX": 0,
  "u_offsetY": 0,
  "u_originX": 0.5,
  "u_originY": 0.5,
  "u_worldWidth": 0,
  "u_worldHeight": 0,
  "u_image": 0,
  "u_imageAspectRatio": 1
} as const;
export type PaperInitial = typeof HERO_PAPER_INITIAL;
export function applyHeroPaperInitial(gl:WebGL2RenderingContext,program:WebGLProgram,settings:PaperInitial=HERO_PAPER_INITIAL){
 gl.useProgram(program);
 for(const [name,value] of Object.entries(settings)){
  const location=gl.getUniformLocation(program,name);
  if(location===null)throw Error("Missing original uniform "+name);
  if(Array.isArray(value))gl.uniform4fv(location,new Float32Array(value));
  else if(name==="u_image"||name==="u_isImage")gl.uniform1i(location,value as number);
  else gl.uniform1f(location,value as number);
 }
}
export function applyHeroPaperFrame(gl:WebGL2RenderingContext,program:WebGLProgram,frame:{time:number;width:number;height:number;pixelRatio:number}){
 gl.useProgram(program);
 const loc=(name:string)=>{const l=gl.getUniformLocation(program,name);if(l===null)throw Error("Missing frame uniform "+name);return l;};
 gl.uniform1f(loc("u_time"),frame.time);gl.uniform2f(loc("u_resolution"),frame.width,frame.height);gl.uniform1f(loc("u_pixelRatio"),frame.pixelRatio);
}
