// TODO: inferred from build — independent preview utility, not original color math.
export function hexToRgb(hex:string):[number,number,number] {if(!/^#[0-9a-f]{6}$/i.test(hex))throw new Error("Expected six-digit hex");return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)) as [number,number,number];}
