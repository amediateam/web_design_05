// PickerStill local f, offset 44773, digest 9aff6e48f97807aba28f95b0d702b58df65a2658a20b660b2fd519e32744d82c.
// The easing function d is passed explicitly; its source is not yet independently established.
export type Waypoint={s:number;scale:number;x:number;y:number};
export function smoothPickerScroll(previous:number,scroll:number){
 let value=previous+(scroll-previous)*.16;if(Math.abs(scroll-value)<.1)value=scroll;return value;
}
export function pickerWaypoint(waypoints:readonly Waypoint[],scroll:number,ease:(v:number)=>number,hold:{x:number;y:number;hold:number}){
 if(waypoints.length<2)return null;
 let index=0;while(index<waypoints.length-2&&scroll>=waypoints[index+1].s)index++;
 const a=waypoints[index],b=waypoints[index+1],t=scroll<=a.s?0:scroll>=b.s?1:ease((scroll-a.s)/(b.s-a.s));
 let x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;const scale=a.scale+(b.scale-a.scale)*t;
 if(hold.hold>0){x+=(hold.x-x)*hold.hold;y+=(hold.y-y)*hold.hold;}
 return {x,y,scale,inverseScale:1/scale,labelY:-(8/scale-8)};
}
export const pickerHoldMotion={grab:{hold:1,duration:.25,ease:"power2.out"},release:{hold:0,duration:.8,ease:"power3.out"}} as const;
