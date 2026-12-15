"use client";
import {useEffect} from "react";
import {gsap} from "gsap";
import Lenis from "lenis";
import {useTheme} from "@/hooks/use-theme";
import {buildHeroTimeline,heroTimelineDefaults,type HeroTimeline} from "@/features/animation/original-motion";
import {attachRecoveredFaq} from "@/features/faq/recovered-faq";
import type {ShapePalette} from "./fixture";
import {mountRecoveredScenes} from "@/features/picker/engine/mount-recovered-scenes";
import {mountRecoveredPicker} from "@/features/picker/engine/mount-recovered-picker";
export default function RecoveredInteractions({shapePalette}:{shapePalette:ShapePalette|null}){
 const {toggle}=useTheme();
 useEffect(()=>{const root=document.querySelector("[data-recovered-page]");if(!root)return;
 const click=(e:Event)=>{const target=e.target instanceof Element?e.target.closest("[data-theme-toggle]"):null;if(target){e.preventDefault();toggle();}};
 root.addEventListener("click",click);return()=>root.removeEventListener("click",click);
 },[toggle]);
 useEffect(()=>{
 const page=document.querySelector("[data-recovered-page]");if(!page)return;
 const reduce=window.matchMedia("(prefers-reduced-motion: reduce)"),hero=page.querySelector("[data-hero]");
 const faqCleanup=attachRecoveredFaq(page,gsap,reduce);
 const sceneCleanup=shapePalette?mountRecoveredScenes(page,shapePalette):()=>{};
 const pickerCleanup=shapePalette?mountRecoveredPicker(page):()=>{};
 let animation:gsap.Context|undefined,scroll:Lenis|undefined;
 const setup=()=>{animation?.revert();animation=undefined;scroll?.destroy();scroll=undefined;
  if(reduce.matches)return;
  // BaseLayout original constructor at offset 18688. Library version candidate 1.3.27.
  scroll=new Lenis({autoRaf:true,autoToggle:true,allowNestedScroll:true,anchors:true});
  if(hero)animation=gsap.context(()=>{const timeline=gsap.timeline({defaults:heroTimelineDefaults});buildHeroTimeline(timeline as unknown as HeroTimeline,name=>hero.querySelectorAll('[data-intro-item="'+name+'"]'));},hero);
 };
 setup();reduce.addEventListener("change",setup);
 return()=>{reduce.removeEventListener("change",setup);faqCleanup();pickerCleanup();sceneCleanup();animation?.revert();scroll?.destroy();};
 },[shapePalette]);
 return null;
}
