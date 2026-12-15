// Observed event family: pointerdown/move/up/cancel. State machine is an independent adapter.
import type {Point} from "./geometry";
export type PointerState=Readonly<{active:number|null;point:Point|null}>;
export type PointerAction=Readonly<{type:"down"|"move"|"up"|"cancel";id:number;point?:Point}>;
export const idlePointer:PointerState={active:null,point:null};
export function pointerTransition(state:PointerState,action:PointerAction):PointerState{
 if(action.type==="down")return state.active===null&&action.point?{active:action.id,point:action.point}:state;
 if(state.active!==action.id)return state;
 if(action.type==="move")return action.point?{active:action.id,point:action.point}:state;
 return {active:null,point:action.type==="up"?(action.point??state.point):state.point};
}
