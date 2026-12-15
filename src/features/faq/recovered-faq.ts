import type { gsap } from "gsap";
// Exact click transition contract from Faq.Dj_BNw-5.js; cleanup added for Next.js route lifecycle.
export function attachRecoveredFaq(root:ParentNode,motion:typeof gsap,reduce:MediaQueryList){
 const cleanups:(()=>void)[]=[];
 for(const details of root.querySelectorAll<HTMLDetailsElement>("[data-faq]")){
  const summary=details.querySelector("summary"),body=details.querySelector<HTMLElement>("[data-faq-body]"),inner=body?.firstElementChild;
  if(!summary||!body||!inner)continue;
  const click=(event:Event)=>{
   event.preventDefault();const open=!("open" in details.dataset);
   if(open)details.dataset.open="";else delete details.dataset.open;
   if(reduce.matches){details.open=open;return;}
   if(open){
    if(!details.open){motion.set(body,{height:0});motion.set(inner,{autoAlpha:0});}
    details.open=true;
    motion.to(body,{height:"auto",duration:.4,ease:"power2.inOut",overwrite:true,clearProps:"height"});
    motion.to(inner,{autoAlpha:1,duration:.4,ease:"power1.inOut",overwrite:true,clearProps:"opacity,visibility"});
   }else{
    motion.to(inner,{autoAlpha:0,duration:.3,ease:"power1.inOut",overwrite:true});
    motion.to(body,{height:0,duration:.35,ease:"power2.inOut",overwrite:true,onComplete:()=>{details.open=false;motion.set([body,inner],{clearProps:"all"});}});
   }
  };
  summary.addEventListener("click",click);cleanups.push(()=>{summary.removeEventListener("click",click);motion.killTweensOf([body,inner]);});
 }
 return()=>cleanups.forEach(fn=>fn());
}
