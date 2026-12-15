import {loupeDpr,loupeBackingSize,loupeScaleBucket,loupeDrawSource,loupeReadColor,loupeGridSize} from "./loupe-math";
import {createCssColorReader,readBodyPalette,shapeRgbToHex} from "./original-color";
// Original Loupe offsets 360, 397, 476, 732, 960, 1236, 1470, 1667.
// Only the unambiguous recovered shape-canvas branch is attached here.
// DOM rasterization and shape-publish debounce remain HOLD.
export function createRecoveredCanvasLoupe(loupe:HTMLElement){
 const canvas=loupe.querySelector<HTMLCanvasElement>("[data-loupe-canvas]"),swatch=loupe.querySelector<HTMLElement>("[data-loupe-swatch]"),value=loupe.querySelector<HTMLElement>("[data-loupe-value]");
 if(!canvas||!swatch||!value)return null;
 const ctx=canvas.getContext("2d"),sample=document.createElement("canvas").getContext("2d",{willReadFrequently:true});if(!ctx||!sample)return null;sample.canvas.width=sample.canvas.height=1;
 const base=(Number(loupe.dataset.read)||91)/2,readColor=createCssColorReader(document);
 let scale=1,bucket=1,dpr=loupeDpr(devicePixelRatio),last="";
 const palette=()=>readBodyPalette(document,readColor);
 function resize(){const rect=canvas!.getBoundingClientRect(),size=loupeBackingSize(canvas!.offsetWidth,canvas!.offsetHeight,rect,dpr,bucket);if(size.width&&size.height){canvas!.width=size.width;canvas!.height=size.height;}}
 function setScale(next:number){scale=next;const b=loupeScaleBucket(next);if(b!==bucket){bucket=b;resize();}}
 function read(){
  const r=loupe.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(!r.width||!r.height||!canvas!.width||!canvas!.height)return;
  const sources=[...document.querySelectorAll<HTMLCanvasElement>("canvas[data-loupe-source][data-recovered-shapes=ready]")].map(c=>({c,rect:c.getBoundingClientRect()})).filter(({rect})=>x>=rect.left&&x<rect.right&&y>=rect.top&&y<rect.bottom);
  if(sources.length!==1){delete loupe.dataset.recoveredLoupe;return;}
  const {c,rect}=sources[0],colors=palette();
  ctx!.clearRect(0,0,canvas!.width,canvas!.height);
  const {cx,cy}=loupeDrawSource(ctx!,c,rect,x,y,base*scale,canvas!.width,canvas!.height);
  const rgb=loupeReadColor(sample!,c,cx,cy,colors.background),hex=shapeRgbToHex(rgb);
  const grid=loupeGridSize(base*scale,dpr),cell=canvas!.width/grid;
  if(cell>=3){const fg=colors.foreground;ctx!.strokeStyle=`rgba(${fg.r},${fg.g},${fg.b},0.012)`;ctx!.lineWidth=1;ctx!.beginPath();for(let i=1;i<grid;i++){const n=Math.round(i*cell)+.5;ctx!.moveTo(n,0);ctx!.lineTo(n,canvas!.height);ctx!.moveTo(0,n);ctx!.lineTo(canvas!.width,n);}ctx!.stroke();}
  if(hex!==last){last=hex;swatch!.style.background=hex;value!.textContent=hex;}
  loupe.dataset.recoveredLoupe="canvas";
 }
 const observer=new ResizeObserver(resize);observer.observe(canvas);const onResize=()=>{dpr=loupeDpr(devicePixelRatio);resize();};window.addEventListener("resize",onResize);resize();
 return {read,setScale,dispose(){observer.disconnect();window.removeEventListener("resize",onResize);delete loupe.dataset.recoveredLoupe;}};
}
