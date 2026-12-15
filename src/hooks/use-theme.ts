"use client";
import {useEffect,useState,useRef} from "react";

export type Theme = "light" | "dark";
const query="(prefers-color-scheme: dark)";
// Evidence: ThemeToggle chunk, root light/dark classes, system preference,
// localStorage key "theme", themechange event. Exact original init and sound remain HOLD.
function stored():Theme|null{
  try { const t=localStorage.getItem("theme");return t==="dark"||t==="light"?t:null; } catch { return null; }
}
function apply(theme:Theme){
  const root=document.documentElement;
  root.classList.remove("light","dark");
  root.classList.add(theme);
  root.style.colorScheme=theme;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach(m=>m.content=theme==="dark"?"#181818":"#f7f6f4");
}
export function useTheme(){
  const [theme,setTheme]=useState<Theme|null>(null);
  const selected=useRef<Theme|null>(null);
  useEffect(()=>{
    const media=window.matchMedia(query);
    selected.current=stored();
    const sync=()=>{const t=selected.current??(media.matches?"dark":"light");apply(t);setTheme(t);};
    sync();media.addEventListener("change",sync);
    return()=>media.removeEventListener("change",sync);
  },[]);
  function toggle(){
    const next=(theme??(window.matchMedia(query).matches?"dark":"light"))==="dark"?"light":"dark";
    selected.current=next;apply(next);setTheme(next);
    try{localStorage.setItem("theme",next);}catch{}
    document.dispatchEvent(new CustomEvent("themechange"));
  }
  return {theme,toggle};
}
