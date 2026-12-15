// Shapes exports t/a/i; digest ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7.
// Canvas CSS parser retains the original shared-context behavior, including invalid CSS handling.
export type RGBObject={r:number;g:number;b:number};
export type RGBAObject=RGBObject&{a:number};
export function shapeRgbToHex({r,g,b}:RGBObject){return "#"+[r,g,b].map(v=>v.toString(16).padStart(2,"0")).join("");}
export function createCssColorReader(doc:Document){
 let context:CanvasRenderingContext2D|null=null;
 return (value:string):RGBAObject=>{
  context??=doc.createElement("canvas").getContext("2d",{willReadFrequently:true});
  if(!context)throw Error("Canvas 2D unavailable");
  context.canvas.width=context.canvas.height=1;context.clearRect(0,0,1,1);
  context.fillStyle=value;context.fillRect(0,0,1,1);
  const [r,g,b,a]=context.getImageData(0,0,1,1).data;
  return {r,g,b,a};
 };
}
export function readBodyPalette(doc:Document,read:(value:string)=>RGBAObject){
 const style=doc.defaultView!.getComputedStyle(doc.body);
 const {r,g,b}=read(style.backgroundColor),fg=read(style.color);
 return {background:{r,g,b},foreground:{r:fg.r,g:fg.g,b:fg.b}};
}
