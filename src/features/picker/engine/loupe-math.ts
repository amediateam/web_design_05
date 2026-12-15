// Digest-locked Loupe helpers: loupe.CdOvyzUI.js, 6d0868e4d8ed27d0f1af3c844eca0114f2a43ee10ca68cb60e13d1757535d007.
// Local offsets h:428, v:476, y:695, b:732, k:1470, j:1667.
export type LoupeRgb={r:number;g:number;b:number};
export const loupeDpr=(devicePixelRatio:number)=>Math.min(devicePixelRatio||1,2);
export function loupeBackingSize(offsetWidth:number,offsetHeight:number,rect:{width:number;height:number},dpr:number,scaleBucket:number){
 const w=offsetWidth||rect.width,h=offsetHeight||rect.height,ratio=Math.min(dpr*scaleBucket,1600/Math.max(w,h,1));
 return {width:Math.round(w*ratio),height:Math.round(h*ratio)};
}
export const loupeGridSize=(base:number,ratio:number)=>Math.max(1,Math.round(base*ratio))|1;
export const loupeScaleBucket=(scale:number)=>Math.max(.25,Math.ceil(scale*4)/4);
export function loupeSourceRect(sourceWidth:number,rect:{width:number;left:number;top:number},clientX:number,clientY:number,base:number){
 const ratio=sourceWidth/rect.width,cx=Math.round((clientX-rect.left)*ratio),cy=Math.round((clientY-rect.top)*ratio),size=loupeGridSize(base,ratio),half=(size-1)/2;
 return {cx,cy,x:cx-half,y:cy-half,size};
}
export function loupeReadColor(context:CanvasRenderingContext2D,source:CanvasImageSource,x:number,y:number,background:LoupeRgb):LoupeRgb{
 context.clearRect(0,0,1,1);context.drawImage(source,x,y,1,1,0,0,1,1);
 const [r,g,b,a]=context.getImageData(0,0,1,1).data;return a>8?{r,g,b}:background;
}
export function loupeDrawSource(context:CanvasRenderingContext2D,source:HTMLCanvasElement,rect:{width:number;left:number;top:number},clientX:number,clientY:number,base:number,destWidth:number,destHeight:number){
 const {cx,cy,x,y,size}=loupeSourceRect(source.width,rect,clientX,clientY,base);
 context.imageSmoothingEnabled=false;context.drawImage(source,x,y,size,size,0,0,destWidth,destHeight);return {cx,cy};
}
