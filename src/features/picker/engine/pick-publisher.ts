// Public pick chunk, SHA256 b1e6c31129456057c08b57cf6f95b1723065ad38d30759f7796c26f98e090660.
// Observed contract: same input is a no-op, root --pick, all hex/name outputs.
// Subscribers inside the original module remain HOLD.
export const DEFAULT_PICK="#f4a48c";
export function pickName(hex:string){return hex.slice(1).toUpperCase();}
export interface PickSurface{
 documentElement:{style:{setProperty(name:string,value:string):void}};
 querySelectorAll(selector:string):Iterable<{textContent:string|null}>;
}
export function createPickPublisher(surface:PickSurface){
 let previous:string|undefined;
 return (hex:string)=>{
  if(hex===previous)return false;
  previous=hex;
  surface.documentElement.style.setProperty("--pick",hex);
  for(const node of surface.querySelectorAll("[data-pick-hex]"))node.textContent=hex;
  const name=pickName(hex);
  for(const node of surface.querySelectorAll("[data-pick-name]"))node.textContent=name;
  return true;
 };
}
