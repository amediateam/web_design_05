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
