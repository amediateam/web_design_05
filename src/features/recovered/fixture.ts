import "server-only";
import fs from "node:fs";
import path from "node:path";
export type Tier={macs:number;price:number};
export type DocsGroup={section:string;pages:{href:string;title:string}[]};
export type IslandData={name:string;client:string|null;props:null|{groups:DocsGroup[];current:string}|{tiers:Tier[];initial:number};error?:string};
export type FixtureNode=string|{tag:string;attrs:Record<string,string|Record<string,string>>;children:FixtureNode[];island?:IslandData};
export type ShapePalette={families:string[];levels:string[]};
export type PageFixture={shapePalette?:ShapePalette|null;route:string;sha256:string;tree:FixtureNode[];bodyAttrs:Record<string,string>;metrics:{nodes:number;svg:number;details:number;islands:number}};
const base=path.join(process.cwd(),".recovery","ui-v42");
export function recoveryEnabled(){return fs.existsSync(path.join(base,"index.json"));}
export function readFixture(route:string):PageFixture|null{
 if(!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/.test(route))return null;
 const file=path.join(base,(route==="/"?"index":route.slice(1).replaceAll("/","__"))+".json");
 if(!fs.existsSync(file))return null;const data=JSON.parse(fs.readFileSync(file,"utf8")) as PageFixture;return data.route===route?data:null;
}
