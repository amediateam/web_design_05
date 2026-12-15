"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import type {PointerEvent as ReactPointerEvent} from "react";
import {backingSize,normalizePoint,type Point} from "../engine/geometry";
import {renderPreview,samplePixel} from "../engine/canvas-renderer";
import {idlePointer,pointerTransition,type PointerState} from "../engine/pointer-state";
export function useCanvasPicker(onPick:(hex:string)=>void){
 const ref=useRef<HTMLCanvasElement>(null),context=useRef<CanvasRenderingContext2D|null>(null),machine=useRef<PointerState>(idlePointer),last=useRef<Point|null>(null);
 const [point,setPoint]=useState<Point|null>(null);
 const paint=useCallback((p:Point)=>{last.current=p;setPoint(p);const ctx=context.current;if(ctx){const c=samplePixel(ctx,p);if(c)onPick(c.hex);}},[onPick]);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  let frame=0;
  const draw=()=>{const b=el.getBoundingClientRect(),size=backingSize(b.width,b.height,window.devicePixelRatio||1);if(!size)return;
   // Limit demo pixel work while keeping normalized coordinates consistent.
   const scale=Math.min(1,720/size.width,480/size.height);
   el.width=Math.max(1,Math.round(size.width*scale));el.height=Math.max(1,Math.round(size.height*scale));
   const ctx=el.getContext("2d",{willReadFrequently:true});context.current=ctx;if(ctx){renderPreview(ctx,el.width,el.height);if(last.current)paint(last.current);}
  };
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);};
  const observer=new ResizeObserver(schedule);observer.observe(el);window.addEventListener("resize",schedule);schedule();
  return()=>{observer.disconnect();window.removeEventListener("resize",schedule);cancelAnimationFrame(frame);context.current=null;machine.current=idlePointer;};
 },[paint]);
 function handle(type:"down"|"move"|"up"|"cancel",e:ReactPointerEvent<HTMLCanvasElement>){
  const el=e.currentTarget;const p=normalizePoint({x:e.clientX,y:e.clientY},el.getBoundingClientRect());
  if(type==="down"&&e.button!==0)return;
  const prior=machine.current,next=pointerTransition(prior,{type,id:e.pointerId,point:p??undefined});machine.current=next;
  if(type==="down"&&prior.active===null&&next.active===e.pointerId)try{el.setPointerCapture(e.pointerId);}catch{}
  if(next!==prior&&type!=="cancel"&&next.point)paint(next.point);
  if((type==="up"||type==="cancel")&&el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);
 }
 function keyboard(key:string){
  const p=last.current??{x:.5,y:.5};const delta=.025;
  const movement:Record<string,Point>={ArrowLeft:{x:-delta,y:0},ArrowRight:{x:delta,y:0},ArrowUp:{x:0,y:-delta},ArrowDown:{x:0,y:delta}};
  const d=movement[key];if(!d)return false;paint({x:Math.max(0,Math.min(1,p.x+d.x)),y:Math.max(0,Math.min(1,p.y+d.y))});return true;
 }
 return {ref,point,handle,keyboard};
}
