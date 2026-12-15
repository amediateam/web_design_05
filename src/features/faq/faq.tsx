"use client";
import {useEffect,useRef} from "react";
import type {MouseEvent,ReactNode} from "react";
import {faqTiming} from "@/features/animation/faq-timing";
// Evidence: native summary, data-faq/body, reduced motion and .4/.3/.35s durations.
// Independent Web Animations adapter. GSAP easing, ordering and exact interruption
// semantics are not yet recovered.
export function FaqItem({question,children}:{question:string;children:ReactNode}){
 const details=useRef<HTMLDetailsElement>(null),body=useRef<HTMLDivElement>(null);
 const running=useRef<Animation[]>([]),closing=useRef(false),generation=useRef(0);
 useEffect(()=>()=>{generation.current++;running.current.forEach(a=>a.cancel());},[]);
 function click(e:MouseEvent<HTMLElement>){
  const d=details.current,b=body.current;if(!d||!b)return;
  const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wasClosing=closing.current;
  if(reduce){generation.current++;running.current.forEach(a=>a.cancel());running.current=[];closing.current=false;return;}
  e.preventDefault();
  const height=d.open?b.getBoundingClientRect().height:0;
  const opacity=d.open?getComputedStyle(b).opacity:"0";
  const open=!d.open||wasClosing;
  const id=++generation.current;
  running.current.forEach(a=>a.cancel());
  running.current=[];
  if(open)d.open=true;
  closing.current=!open;
  const to=open?b.scrollHeight:0;
  const h=b.animate([{height:height+"px"},{height:to+"px"}],{duration:open?faqTiming.openHeight:faqTiming.closeHeight,easing:"ease",fill:"both"});
  const alpha=b.animate([{opacity},{opacity:open?"1":"0"}],{duration:open?faqTiming.openOpacity:faqTiming.closeOpacity,easing:"ease",fill:"both"});
  running.current=[h,alpha];
  Promise.allSettled([h.finished,alpha.finished]).then(()=>{
    if(generation.current!==id)return;
    if(!open)d.open=false;
    closing.current=false;
    h.cancel();alpha.cancel();running.current=[];
  });
 }
 return <details ref={details} data-faq><summary onClick={click}>{question}</summary><div ref={body} data-faq-body className="faq-body">{children}</div></details>;
}
export default function Faq(){
 return <section id="faq" className="recovery-section two-column"><div><h2>FAQ</h2><p>Recovery test content — not original product answers.</p></div><div><FaqItem question="What is this preview?"><p>A local migration scaffold for testing website behavior.</p></FaqItem><FaqItem question="Is the native application included?"><p>No. Native macOS functionality is outside this web recovery.</p></FaqItem></div></section>;
}
