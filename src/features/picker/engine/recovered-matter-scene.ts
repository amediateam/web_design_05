import Matter from "matter-js";
import type {ShapePalette} from "@/features/recovered/fixture";
import {shapeRgbToHex} from "./original-color";
import {buildSceneWalls,spawnShape,drawSceneShape,updateSceneBodies,type SceneShape} from "./matter-shapes";
// Shapes d: exact scene constants, spawn/recycle/draw algorithms, and start/stop.
// Cleanup and fine-pointer-only mouse attachment are explicit Next.js lifecycle adapters;
// mobile drag event parity is not claimed.
type SceneOptions={canvas:HTMLCanvasElement;palette:ShapePalette;max:number;from:string;autostart:boolean;onPick?:(color:string)=>void};
function opaqueReader(doc:Document){
 const c=doc.createElement("canvas").getContext("2d",{willReadFrequently:true});if(!c)throw Error("Canvas unavailable");c.canvas.width=c.canvas.height=1;
 return (value:string)=>{c.fillStyle="#000";c.fillRect(0,0,1,1);c.fillStyle=value;c.fillRect(0,0,1,1);const [r,g,b]=c.getImageData(0,0,1,1).data;return {r,g,b};};
}
export function createRecoveredMatterScene(options:SceneOptions){
 const {canvas,palette}=options,doc=canvas.ownerDocument,win=doc.defaultView!,ctx=canvas.getContext("2d");if(!ctx)return null;
 const read=opaqueReader(doc),style=win.getComputedStyle(doc.documentElement);
 const colors=palette.families.flatMap(f=>palette.levels.map(l=>style.getPropertyValue("--color-"+f+l).trim()).filter(Boolean).map(v=>shapeRgbToHex(read(v))));
 if(!colors.length)return null; // no substitute palette
 const reduce=win.matchMedia("(prefers-reduced-motion: reduce)").matches,dpr=Math.min(win.devicePixelRatio||1,2);
 const engine=Matter.Engine.create({enableSleeping:true});engine.gravity.y=1;
 let width=0,height=0,walls:Matter.Body[]=[],shapes:SceneShape[]=[],frame:number|null=null,last=0,next=0,disposed=false;
 const cfg=()=>({width,height,colors,from:options.from,max:options.max});
 function draw(){ctx!.clearRect(0,0,width,height);for(const shape of shapes)drawSceneShape(ctx!,shape);}
 function resize(){
  const b=canvas.getBoundingClientRect();width=Math.round(b.width);height=Math.round(b.height);
  if(!width||!height)return;
  canvas.width=width*dpr;canvas.height=height*dpr;ctx!.setTransform(dpr,0,0,dpr,0,0);
  walls=buildSceneWalls(engine.world,walls,width,height,options.from);
  for(const shape of shapes)Matter.Sleeping.set(shape.body,false);
  if(frame===null)draw();
 }
 resize();
 if(!width||!height){Matter.Engine.clear(engine);return null;}
 if(reduce){for(let i=0;i<options.max;i++)shapes.push(spawnShape(engine.world,cfg(),-80-i*70));for(let i=0;i<900;i++)Matter.Engine.update(engine,1000/60);draw();}
 const observer=new ResizeObserver(resize);observer.observe(canvas);
 const pick=(x:number,y:number)=>{const matches=Matter.Query.point(shapes.map(s=>s.body),{x,y}),body=matches[matches.length-1];return body?shapes.find(s=>s.body===body)?.color??null:null;};
 let mouse:Matter.Mouse|undefined,constraint:Matter.MouseConstraint|undefined;
 if(win.matchMedia("(pointer: fine)").matches){
  mouse=Matter.Mouse.create(canvas);mouse.pixelRatio=dpr;
  const callbacks=mouse as unknown as Record<string,EventListener>;
  // Preserve document scrolling; detach the wheel listener on this owned canvas.
  if(callbacks.mousewheel){canvas.removeEventListener("wheel",callbacks.mousewheel);canvas.removeEventListener("mousewheel",callbacks.mousewheel);canvas.removeEventListener("DOMMouseScroll",callbacks.mousewheel);}
  constraint=Matter.MouseConstraint.create(engine,{mouse,constraint:{stiffness:.2,damping:.1,render:{visible:false}}});
  Matter.Composite.add(engine.world,constraint);
  Matter.Events.on(constraint,"startdrag",event=>{const body=(event as typeof event&{body:Matter.Body}).body;if(!body)return;Matter.Sleeping.set(body,false);const shape=shapes.find(s=>s.body===body);if(shape)options.onPick?.(shape.color);});
 }
 function tick(time:number){if(disposed)return;next=updateSceneBodies(engine,shapes,cfg(),time,last,next);last=time;draw();frame=requestAnimationFrame(tick);}
 function start(){if(frame===null&&!disposed){last=performance.now();frame=requestAnimationFrame(tick);}}
 function stop(){if(frame!==null){cancelAnimationFrame(frame);frame=null;}}
 const onPointer=(event:PointerEvent)=>{if(mouse)return;const b=canvas.getBoundingClientRect(),color=pick(event.clientX-b.left,event.clientY-b.top);if(color)options.onPick?.(color);};
 canvas.addEventListener("pointerdown",onPointer);
 canvas.dataset.recoveredShapes="ready";canvas.dataset.recoveredMax=String(options.max);
 if(options.autostart)start();
 return {start,stop,colorAt:pick,dispose(){if(disposed)return;disposed=true;stop();observer.disconnect();canvas.removeEventListener("pointerdown",onPointer);
  if(mouse){const cb=mouse as unknown as Record<string,EventListener>;for(const [event,key] of [["mousemove","mousemove"],["mousedown","mousedown"],["mouseup","mouseup"],["wheel","mousewheel"],["mousewheel","mousewheel"],["DOMMouseScroll","mousewheel"],["touchmove","mousemove"],["touchstart","mousedown"],["touchend","mouseup"]])if(cb[key])canvas.removeEventListener(event,cb[key]);Matter.Mouse.clearSourceEvents(mouse);}
  if(constraint)Matter.Events.off(constraint,"startdrag");Matter.Events.off(engine,"beforeUpdate");Matter.Composite.clear(engine.world,false,true);Matter.Engine.clear(engine);shapes=[];delete canvas.dataset.recoveredShapes;delete canvas.dataset.recoveredMax;
 }};
}
