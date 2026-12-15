"use client";
import {useEffect,useState,useRef} from "react";
import {THEME_KEY,THEME_EVENT,SYSTEM_THEME_QUERY,parseTheme,resolveTheme,oppositeTheme,type Theme} from "@/features/theme/theme-engine";
function stored():Theme|null{try{return parseTheme(localStorage.getItem(THEME_KEY));}catch{return null;}}
function apply(choice:Theme|null,theme:Theme){
 const root=document.documentElement;root.classList.remove("light","dark");
 // V2 original default-light profile has no explicit theme class until selection.
 if(choice)root.classList.add(choice);
 root.style.colorScheme=theme;
 document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach(m=>m.content=theme==="dark"?"#181818":"#f7f6f4");
}
export function useTheme(){
 const [theme,setTheme]=useState<Theme|null>(null),selected=useRef<Theme|null>(null);
 useEffect(()=>{const media=window.matchMedia(SYSTEM_THEME_QUERY);selected.current=stored();const sync=()=>{const t=resolveTheme(selected.current,media.matches);apply(selected.current,t);setTheme(t);};sync();media.addEventListener("change",sync);return()=>media.removeEventListener("change",sync);},[]);
 function toggle(){const next=oppositeTheme(theme??resolveTheme(selected.current,window.matchMedia(SYSTEM_THEME_QUERY).matches));selected.current=next;apply(next,next);setTheme(next);try{localStorage.setItem(THEME_KEY,next);}catch{}document.dispatchEvent(new CustomEvent(THEME_EVENT));}
 return {theme,toggle};
}
