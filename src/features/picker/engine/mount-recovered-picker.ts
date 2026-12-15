import {gsap} from "gsap";
import {createRecoveredCanvasLoupe} from "./recovered-canvas-loupe";
import {smoothPickerScroll,pickerWaypoint,pickerHoldMotion} from "./picker-scroll";
import {pickerPower1InOut} from "@/features/animation/original-motion";
type ElementPoint={el:Element;scale:number;s:number};
const center=(e:Element)=>{const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};};
// Exact waypoint construction from PickerStill offset 43386; no inferred CSS coordinates.
export function buildRecoveredWaypoints(root:ParentNode,loupe:HTMLElement,hero:Element,widget:Element,parent:Element,scroll:number,viewportHeight:number){
 const scale=widget.getBoundingClientRect().width/loupe.offsetWidth,heroBottom=hero.getBoundingClientRect().bottom+scroll,arrival=center(widget).y+scroll-viewportHeight/2;
 const initial:ElementPoint[]=[{el:parent,scale:1,s:heroBottom-viewportHeight},{el:widget,scale,s:arrival},{el:widget,scale,s:arrival+viewportHeight*.35}];
 const targets=[...root.querySelectorAll<HTMLElement>("[data-waypoint]")].map(el=>({el,scale:Number(el.dataset.waypoint)||.32,s:el.dataset.arrive==="visible"?el.getBoundingClientRect().bottom+scroll-viewportHeight:center(el).y+scroll-viewportHeight/2}));
 for(let i=0;i<targets.length;){let j=i+1;for(;j<targets.length&&targets[j].s-targets[j-1].s<viewportHeight*.2;){}const group=targets.slice(i,j);
  if(group.length>1){const avg=group.reduce((a,b)=>a+b.s,0)/group.length,range=viewportHeight*.5;group.forEach((p,k)=>{p.s=avg-range/2+range*k/(group.length-1);});}
  initial.push(...group);i=j;
 }
 return initial.sort((a,b)=>a.s-b.s);
}
export function mountRecoveredPicker(root:ParentNode){
 const cleanups:(()=>void)[]=[];
 const loupe=root.querySelector<HTMLElement>("[data-loupe]"),hero=root.querySelector("[data-hero]"),widget=root.querySelector("[data-pad] [data-widget]");
 const canvasLoupe=loupe&&createRecoveredCanvasLoupe(loupe);
 if(loupe&&canvasLoupe){
  gsap.ticker.add(canvasLoupe.read);cleanups.push(()=>{gsap.ticker.remove(canvasLoupe.read);canvasLoupe.dispose();});
  const bar=loupe.querySelector("[data-loupe-bar]"),parent=loupe.parentElement;
  if(hero&&widget&&bar&&parent){
   const mm=gsap.matchMedia();mm.add("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",()=>{
    let points:ElementPoint[]=[],scroll=window.scrollY;
    const hold={hold:0,x:0,y:0,dx:0,dy:0,on:false};
    const layout=()=>{if(loupe.offsetWidth)points=buildRecoveredWaypoints(root,loupe,hero,widget,parent,window.scrollY,window.innerHeight);};
    layout();const timer=setTimeout(layout,1200);window.addEventListener("resize",layout);
    const down=(event:PointerEvent)=>{if(event.button!==0)return;event.preventDefault();loupe.setPointerCapture(event.pointerId);const p=center(loupe);hold.dx=p.x-event.clientX;hold.dy=p.y-event.clientY;hold.x=p.x;hold.y=p.y;hold.on=true;loupe.classList.add("cursor-grabbing");gsap.to(hold,pickerHoldMotion.grab);};
    const move=(event:PointerEvent)=>{if(hold.on){hold.x=event.clientX+hold.dx;hold.y=event.clientY+hold.dy;}};
    const release=()=>{if(hold.on){hold.on=false;loupe.classList.remove("cursor-grabbing");gsap.to(hold,pickerHoldMotion.release);}};
    const frame=()=>{scroll=smoothPickerScroll(scroll,window.scrollY);const p=pickerWaypoint(points.map(t=>({...t,...center(t.el)})),scroll,pickerPower1InOut,hold);if(!p)return;
     const origin=center(parent);gsap.set(loupe,{x:p.x-origin.x,y:p.y-origin.y,scale:p.scale});canvasLoupe.setScale(p.scale);gsap.set(bar,{scale:p.inverseScale,y:p.labelY});
    };
    loupe.style.pointerEvents="auto";loupe.classList.add("cursor-grab");loupe.addEventListener("pointerdown",down);loupe.addEventListener("pointermove",move);loupe.addEventListener("pointerup",release);loupe.addEventListener("pointercancel",release);gsap.ticker.add(frame);
    return()=>{clearTimeout(timer);window.removeEventListener("resize",layout);gsap.ticker.remove(frame);gsap.killTweensOf(hold);loupe.removeEventListener("pointerdown",down);loupe.removeEventListener("pointermove",move);loupe.removeEventListener("pointerup",release);loupe.removeEventListener("pointercancel",release);loupe.style.pointerEvents="";loupe.classList.remove("cursor-grab","cursor-grabbing");gsap.set(loupe,{clearProps:"transform"});gsap.set(bar,{clearProps:"transform"});};
   });cleanups.push(()=>mm.revert());
  }
 }
 const pad=root.querySelector<HTMLElement>("[data-pad-scene]"),padLoupe=pad?.querySelector<HTMLElement>("[data-loupe]");
 if(pad&&padLoupe&&padLoupe!==loupe&&!matchMedia("(pointer: fine)").matches){const reader=createRecoveredCanvasLoupe(padLoupe);if(reader){let active=false;const obs=new IntersectionObserver(([entry])=>{const next=!!entry?.isIntersecting;if(next!==active){active=next;if(next)gsap.ticker.add(reader.read);else gsap.ticker.remove(reader.read);}},{threshold:.1});obs.observe(pad);cleanups.push(()=>{obs.disconnect();gsap.ticker.remove(reader.read);reader.dispose();});}}
 return()=>cleanups.reverse().forEach(fn=>fn());
}
