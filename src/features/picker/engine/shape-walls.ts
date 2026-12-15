// Shapes resize closure O at offset 85817, digest ef446eb7f13c97f235e7d2b6499f1224737ee26161fbd165fb6f17b59f0e9ea7.
// Geometry only; complete simulation and random spawn lifecycle remain HOLD.
export function shapeWalls(width:number,height:number,side:string){
 width=Math.round(width);height=Math.round(height);
 const x=side==="left"?-260:-100;
 return [
 {x:width/2,y:height+100,width:width+800,height:200,options:{isStatic:true}},
 {x,y:height/2,width:200,height:height*4,options:{isStatic:true}},
 {x:width+100,y:height/2,width:200,height:height*4,options:{isStatic:true}}
 ];
}
export const originalShapeMaterial={restitution:.35,friction:.5,frictionAir:.012} as const;
export const cappedPhysicsDelta=(now:number,last:number)=>Math.min(now-last,1000/30);
