import {clamp} from "./color-math";
export type Point=Readonly<{x:number;y:number}>;
export type Rect=Readonly<{left:number;top:number;width:number;height:number}>;
export function normalizePoint(client:Point,rect:Rect):Point|null{
 if(![client.x,client.y,rect.left,rect.top,rect.width,rect.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)return null;
 return {x:clamp((client.x-rect.left)/rect.width),y:clamp((client.y-rect.top)/rect.height)};
}
export function pixelPoint(point:Point,width:number,height:number):Point|null{
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0)return null;
 return {x:Math.min(width-1,Math.floor(clamp(point.x)*width)),y:Math.min(height-1,Math.floor(clamp(point.y)*height))};
}
export function backingSize(width:number,height:number,dpr:number){
 if(![width,height,dpr].every(Number.isFinite)||width<=0||height<=0||dpr<=0)return null;
 const scale=Math.min(dpr,3,4096/width,4096/height);
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
