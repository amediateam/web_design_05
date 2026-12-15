// Original observed Lenis helper expressions (BaseLayout offsets 15 and 4541).
export const lenisClamp=(min:number,max:number,value:number)=>Math.max(min,Math.min(max,value));
export const lenisExpo=(value:number)=>Math.min(1,1.001-2**(-10*value));
export const lenisObservedOptions={wheelMultiplier:1,touchMultiplier:1} as const;
// Hero GSAP options extracted from original Hero chunk; sequence and selector mapping remain HOLD.
export const heroMotionCandidates=[
 {opacity:0,scale:1.06,duration:1.1},{opacity:0,duration:1.1},
 {opacity:0,y:24,duration:.8,stagger:.06},{opacity:0,y:16,duration:.7},
 {opacity:0,y:12,duration:.6,stagger:.06},{opacity:0,duration:.6}
] as const;

export const lenisLerp=(start:number,end:number,t:number)=>(1-t)*start+t*end;
export const lenisDamp=(start:number,end:number,lambda:number,dt:number)=>lenisLerp(start,end,1-Math.exp(-lambda*dt));
export const pickerEaseName="power1.inOut";
export const pickerPower1InOut=(t:number)=>t<.5?2*t*t:1-2*(1-t)*(1-t);
export type HeroTimeline={from(target:unknown,options:Record<string,number>,position?:number):HeroTimeline};
export function buildHeroTimeline(timeline:HeroTimeline,select:(name:string)=>unknown){
 return timeline.from(select("mark"),{opacity:0,scale:1.06,duration:1.1})
  .from(select("still"),{opacity:0,duration:1.1},0)
  .from(select("word"),{opacity:0,y:24,duration:.8,stagger:.06},.25)
  .from(select("lede"),{opacity:0,y:16,duration:.7},.55)
  .from(select("pill"),{opacity:0,y:12,duration:.6,stagger:.06},.7)
  .from(select("fine"),{opacity:0,duration:.6},.85);
}
export const heroTimelineDefaults={ease:"power3.out"} as const;
