import type {ShapePalette} from "@/features/recovered/fixture";
import {createRecoveredMatterScene} from "./recovered-matter-scene";
import {createPickPublisher} from "./pick-publisher";
// Exact original caller options from HeroScene, Pricing and Closing public chunks.
export function mountRecoveredScenes(root:ParentNode,palette:ShapePalette){
 const publish=createPickPublisher(document),cleanups:(()=>void)[]=[];
 const specs=[
 {parent:"[data-scene]",canvas:"[data-scene-canvas]",max:90,from:"top",autostart:true,threshold:0,pick:true},
 {parent:"[data-pricing-pile]",canvas:"[data-pricing-canvas]",max:48,from:"left",autostart:false,threshold:.1,pick:true},
 {parent:"[data-closing]",canvas:"[data-closing-canvas]",max:70,from:"top",autostart:false,threshold:.1,pick:false}
 ];
 for(const spec of specs){
  if(spec.from==="left"&&!matchMedia("(pointer: fine)").matches)continue;
  const parent=root.querySelector<HTMLElement>(spec.parent),canvas=parent?.querySelector<HTMLCanvasElement>(spec.canvas);if(!parent||!canvas)continue;
  if(spec.parent==="[data-scene]"&&parent.dataset.defaultPick)publish(parent.dataset.defaultPick);
  const scene=createRecoveredMatterScene({canvas,palette,max:spec.max,from:spec.from,autostart:spec.autostart,onPick:spec.pick?publish:undefined});if(!scene)continue;
  const observer=new IntersectionObserver(([entry])=>entry?.isIntersecting?scene.start():scene.stop(),{threshold:spec.threshold});observer.observe(parent);
  cleanups.push(()=>{observer.disconnect();scene.dispose();});
 }
 return()=>cleanups.forEach(fn=>fn());
}
