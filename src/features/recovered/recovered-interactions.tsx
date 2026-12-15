"use client";
import {useEffect} from "react";
import {useTheme} from "@/hooks/use-theme";
import {buildHeroTimeline,heroTimelineDefaults,type HeroTimeline} from "@/features/animation/original-motion";
export default function RecoveredInteractions(){
 const {toggle}=useTheme();
 useEffect(()=>{const root=document.querySelector("[data-recovered-page]");if(!root)return;
 const click=(e:Event)=>{const target=e.target instanceof Element?e.target.closest("[data-theme-toggle]"):null;if(target){e.preventDefault();toggle();}};
 root.addEventListener("click",click);return()=>root.removeEventListener("click",click);
 },[toggle]);
 useEffect(()=>{let cancelled=false;let cleanup:(()=>void)|undefined;
 const root=document.querySelector("[data-recovered-page] [data-hero]");if(!root||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
 void import("gsap").then(({gsap})=>{if(cancelled)return;const ctx=gsap.context(()=>{const timeline=gsap.timeline({defaults:heroTimelineDefaults});buildHeroTimeline(timeline as unknown as HeroTimeline,name=>root.querySelectorAll('[data-intro-item="'+name+'"]'));},root);cleanup=()=>ctx.revert();});
 return()=>{cancelled=true;cleanup?.();};
 },[]);
 return null;
}
