// Independent standards-based preview math. Original Shapes/PickerStill math is HOLD.
export type Rgb=readonly [number,number,number];
export type Hsl=readonly [number,number,number];
export function clamp(value:number,min=0,max=1){if(!Number.isFinite(value)||!Number.isFinite(min)||!Number.isFinite(max)||min>max)throw new RangeError("Invalid numeric range");return Math.min(max,Math.max(min,value));}
export function parseHex(hex:string):Rgb{if(!/^#[0-9a-f]{6}$/i.test(hex))throw new Error("Expected six-digit hex");return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)) as unknown as Rgb;}
export function rgbToHex(rgb:Rgb){return "#"+rgb.map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,"0")).join("");}
export function rgbToHsl(rgb:Rgb):Hsl{
 const [r,g,b]=rgb.map(v=>clamp(v,0,255)/255);const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min,l=(max+min)/2;
 if(!d)return [0,0,l];
 const h=max===r?(g-b)/d:max===g?(b-r)/d+2:(r-g)/d+4;
 return [((h*60)%360+360)%360,d/(1-Math.abs(2*l-1)),l];
}
export function hslToRgb([h,s,l]:Hsl):Rgb{
 if(!Number.isFinite(h))throw new RangeError("Invalid hue");
 const hue=((h%360)+360)%360/60, sat=clamp(s),light=clamp(l),c=(1-Math.abs(2*light-1))*sat,x=c*(1-Math.abs(hue%2-1)),m=light-c/2;
 const a=hue<1?[c,x,0]:hue<2?[x,c,0]:hue<3?[0,c,x]:hue<4?[0,x,c]:hue<5?[x,0,c]:[c,0,x];
 return a.map(v=>Math.round((v+m)*255)) as unknown as Rgb;
}
