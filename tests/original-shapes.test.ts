import test from "node:test";
import assert from "node:assert/strict";
import {shapeBoundary} from "../src/features/picker/engine/shape-boundary";
import {shapeRgbToHex} from "../src/features/picker/engine/original-color";
test("shape boundary removes filled interior",()=>{const data=new Uint8ClampedArray(24*24*4);for(let i=3;i<data.length;i+=4)data[i]=255;const canvas={width:24,height:24,getContext:()=>({getImageData:()=>({data})})} as unknown as HTMLCanvasElement;const out=shapeBoundary(canvas,{x:0,y:0,w:24,h:24});assert.equal(out.length,8);assert.equal(out[0].radius,5.6);assert.ok(out.every(c=>c.options.isStatic&&c.options.friction===.6));});
test("shape RGB formatting",()=>assert.equal(shapeRgbToHex({r:0,g:15,b:255}),"#000fff"));
