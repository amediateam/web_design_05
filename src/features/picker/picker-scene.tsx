"use client";
import {useCanvasPicker} from "./hooks/use-canvas-picker";
export default function PickerScene({hex,onPick}:{hex:string;onPick:(value:string)=>void}){
 const {ref,point,handle,keyboard}=useCanvasPicker(onPick);
 return <div data-pad-scene className="picker-preview">
  <div className="picker-canvas-wrap">
   <canvas ref={ref} data-recovery-picker aria-label="Preview color field, use arrow keys or drag" tabIndex={0}
    onPointerDown={e=>handle("down",e)} onPointerMove={e=>handle("move",e)} onPointerUp={e=>handle("up",e)} onPointerCancel={e=>handle("cancel",e)} onLostPointerCapture={e=>handle("cancel",e)}
    onKeyDown={e=>{if(keyboard(e.key))e.preventDefault();}}/>
   {point&&<span aria-hidden="true" data-loupe className="picker-loupe" style={{left:(point.x*100)+"%",top:(point.y*100)+"%",backgroundColor:hex}}/>}
  </div>
  <p className="eyebrow">Independent canvas engine · original shapes pending</p>
 </div>;
}
