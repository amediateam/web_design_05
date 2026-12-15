// Synthetic gradient for local testing; no claim of original shape geometry or palette.
import {hslToRgb,type Rgb} from "./color-math";
import {shapeRgbToHex} from "./original-color";
import {pixelPoint,type Point} from "./geometry";
export function previewColor(point:Point):Rgb{return hslToRgb([point.x*360,0.8,0.9-point.y*0.7]);}
export function renderPreview(ctx:CanvasRenderingContext2D,width:number,height:number){
 const image=ctx.createImageData(width,height);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const rgb=previewColor({x:x/Math.max(1,width-1),y:y/Math.max(1,height-1)}),i=(y*width+x)*4;
  image.data[i]=rgb[0];image.data[i+1]=rgb[1];image.data[i+2]=rgb[2];image.data[i+3]=255;
 }
 ctx.putImageData(image,0,0);
}
export function samplePixel(ctx:CanvasRenderingContext2D,p:Point):{rgb:Rgb;hex:string}|null{
 const pixel=pixelPoint(p,ctx.canvas.width,ctx.canvas.height);if(!pixel)return null;
 const d=ctx.getImageData(pixel.x,pixel.y,1,1).data;
 const rgb:Rgb=[d[0],d[1],d[2]];return {rgb,hex:shapeRgbToHex({r:rgb[0],g:rgb[1],b:rgb[2]})};
}
