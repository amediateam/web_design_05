// Original Shapes export r (local i), digest ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7.
// Recovered alpha-boundary sampling and circle geometry; physics body integration remains HOLD.
export type Bounds={x:number;y:number;w:number;h:number};
export type BoundaryCircle={x:number;y:number;radius:number;options:{isStatic:true;friction:number}};
export function shapeBoundary(canvas:Pick<HTMLCanvasElement,"width"|"height"|"getContext">,bounds:Bounds,step=8):BoundaryCircle[]{
 const columns=Math.ceil(bounds.w/step),rows=Math.ceil(bounds.h/step);
 if(columns<=0||rows<=0)return [];
 const ctx=canvas.getContext("2d",{willReadFrequently:true}) as CanvasRenderingContext2D;
 const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
 const sx=canvas.width/bounds.w,sy=canvas.height/bounds.h,mask=new Uint8Array(columns*rows);
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
  const px=Math.min(canvas.width-1,Math.floor((x+.5)*step*sx)),py=Math.min(canvas.height-1,Math.floor((y+.5)*step*sy));
  mask[y*columns+x]=Number(data[(py*canvas.width+px)*4+3]>127);
 }
 const at=(x:number,y:number)=>x<0||y<0||x>=columns||y>=rows?0:mask[y*columns+x];
 const result:BoundaryCircle[]=[];
 for(let y=0;y<rows;y++)for(let x=0;x<columns;x++)if(at(x,y)&&!(at(x-1,y)&&at(x+1,y)&&at(x,y-1)&&at(x,y+1)))
  result.push({x:bounds.x+(x+.5)*step,y:bounds.y+(y+.5)*step,radius:step*.7,options:{isStatic:true,friction:.6}});
 return result;
}
