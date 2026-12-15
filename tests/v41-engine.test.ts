import test from "node:test";import assert from "node:assert/strict";
import {loupeDpr,loupeGridSize,loupeScaleBucket,loupeSourceRect} from "../src/features/picker/engine/loupe-math";
import {smoothPickerScroll,pickerWaypoint} from "../src/features/picker/engine/picker-scroll";
import {shapeWalls,cappedPhysicsDelta} from "../src/features/picker/engine/shape-walls";
import {lenisClamp,lenisExpo} from "../src/features/animation/original-motion";
test("Loupe original sampling contracts",()=>{assert.equal(loupeDpr(3),2);assert.equal(loupeGridSize(8,1),9);assert.equal(loupeScaleBucket(.26),.5);assert.deepEqual(loupeSourceRect(200,{width:100,left:10,top:20},60,70,3),{cx:100,cy:100,x:97,y:97,size:7});});
test("Picker scroll and waypoint math",()=>{assert.equal(smoothPickerScroll(0,100),16);assert.equal(smoothPickerScroll(99.95,100),100);assert.deepEqual(pickerWaypoint([{s:0,scale:1,x:0,y:0},{s:100,scale:2,x:100,y:100}],50,x=>x,{hold:0,x:0,y:0}),{x:50,y:50,scale:1.5,inverseScale:1/1.5,labelY:-(8/1.5-8)});});
test("Shape walls and frame cap",()=>{assert.equal(shapeWalls(100,200,"left")[1].x,-260);assert.equal(shapeWalls(100,200,"right")[1].x,-100);assert.equal(cappedPhysicsDelta(100,0),1000/30);});
test("Lenis observed helper math",()=>{assert.equal(lenisClamp(0,1,2),1);assert.equal(lenisExpo(1),1);});
