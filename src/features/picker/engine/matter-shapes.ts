// Exact application-level shape spawn and recycle contracts recovered from shapes.m0J_HT41.js
// at offsets 86436, 86615, 87778 and 88299. Scene initialization and DOM hookup are separate.
import Matter from "matter-js";
import {originalShapeMaterial,cappedPhysicsDelta,shapeWalls} from "./shape-walls";
export type ShapeKind="circle"|"poly"|"capsule";
export type SceneShape={body:Matter.Body;color:string;kind:ShapeKind;w:number;h:number};
export const between=(random:()=>number,min:number,max:number)=>min+random()*(max-min);
export function recycleLeft(body:Matter.Body,width:number,sceneWidth:number,sceneHeight:number,random:()=>number=Math.random){
 const rand=(a:number,b:number)=>between(random,a,b);
 Matter.Body.setPosition(body,{x:-width-rand(10,60),y:rand(sceneHeight*.35,sceneHeight*.8)});
 Matter.Body.setVelocity(body,{x:rand(4,12)*(sceneWidth/480),y:-rand(4,9)});
 Matter.Body.setAngularVelocity(body,rand(-.25,.25));Matter.Sleeping.set(body,false);
}
export function spawnShape(world:Matter.Composite,config:{width:number;height:number;colors:readonly string[];from:string;spawnX?:(width:number,size:number)=>number},y=-80,random:()=>number=Math.random):SceneShape{
 const rand=(a:number,b:number)=>between(random,a,b);
 const color=config.colors[Math.floor(random()*config.colors.length)]??"#ccc",size=rand(14,44);
 const x=Math.min(Math.max(config.spawnX?.(config.width,size)??rand(size,config.width-size),size),config.width-size);
 const options={...originalShapeMaterial,angle:rand(0,Math.PI)},kind=random();
 let shape:SceneShape;
 if(kind<.35)shape={body:Matter.Bodies.circle(x,y,size/2,options),color,kind:"circle",w:size,h:size};
 else if(kind<.6)shape={body:Matter.Bodies.rectangle(x,y,size,size,{...options,chamfer:{radius:size*.18}}),color,kind:"poly",w:size,h:size};
 else if(kind<.8)shape={body:Matter.Bodies.polygon(x,y,3,size*.62,{...options,chamfer:{radius:size*.12}}),color,kind:"poly",w:size,h:size};
 else shape={body:Matter.Bodies.rectangle(x,y,size*1.7,size*.8,{...options,chamfer:{radius:size*.4}}),color,kind:"capsule",w:size*1.7,h:size*.8};
 Matter.Composite.add(world,shape.body);if(config.from==="left")recycleLeft(shape.body,size,config.width,config.height,random);return shape;
}
export function drawSceneShape(ctx:CanvasRenderingContext2D,shape:SceneShape){
 ctx.fillStyle=shape.color;ctx.beginPath();
 if(shape.kind==="circle")ctx.arc(shape.body.position.x,shape.body.position.y,shape.w/2,0,Math.PI*2);
 else{const vertices=shape.body.vertices;ctx.moveTo(vertices[0].x,vertices[0].y);for(let i=1;i<vertices.length;i++)ctx.lineTo(vertices[i].x,vertices[i].y);ctx.closePath();}
 ctx.fill();
}
export function buildSceneWalls(world:Matter.Composite,old:readonly Matter.Body[],width:number,height:number,from:string,obstacles:readonly Matter.Body[]=[]){
 Matter.Composite.remove(world,[...old]);
 const bodies=[...shapeWalls(width,height,from).map(w=>Matter.Bodies.rectangle(w.x,w.y,w.width,w.height,w.options)),...obstacles];
 Matter.Composite.add(world,bodies);return bodies;
}
export function updateSceneBodies(engine:Matter.Engine,shapes:SceneShape[],config:{width:number;height:number;from:string;max:number;colors:readonly string[];spawnX?:(width:number,size:number)=>number},time:number,previous:number,nextSpawn:number,random:()=>number=Math.random){
 if(shapes.length<config.max&&time>=nextSpawn){shapes.push(spawnShape(engine.world,config,-80,random));nextSpawn=time+between(random,100,240);}
 Matter.Engine.update(engine,cappedPhysicsDelta(time,previous));
 for(const shape of shapes){
  const {x,y}=shape.body.position;
  if(y>config.height+200){if(config.from==="left")recycleLeft(shape.body,shape.w,config.width,config.height,random);else Matter.Body.setPosition(shape.body,{x:between(random,40,config.width-40),y:-80});}
  else if(config.from==="left"&&x< -shape.w&&shape.body.speed<.05)recycleLeft(shape.body,shape.w,config.width,config.height,random);
 }
 return nextSpawn;
}
