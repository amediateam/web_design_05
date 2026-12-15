import {createElement,Fragment} from "react";
import type {ReactNode,CSSProperties} from "react";
import type {FixtureNode,PageFixture} from "./fixture";
import RecoveredInteractions from "./recovered-interactions";
const mapping:Record<string,string>={class:"className",tabindex:"tabIndex",for:"htmlFor",colspan:"colSpan",rowspan:"rowSpan",datetime:"dateTime",viewbox:"viewBox",srcset:"srcSet",gradientunits:"gradientUnits",gradienttransform:"gradientTransform",preserveaspectratio:"preserveAspectRatio"};
const bool=new Set(["open","hidden","disabled","checked","selected"]);
const voids=new Set(["br","hr","img","input","source"]);
const camel=(s:string)=>s.replace(/-([a-z])/g,(_,c:string)=>c.toUpperCase());
function node(n:FixtureNode,key:string):ReactNode{
 if(typeof n==="string")return n;
 if(n.tag==="fragment")return <Fragment key={key}>{n.children.map((c,i)=>node(c,key+"."+i))}</Fragment>;
 const props:Record<string,unknown>={key};
 for(const [k,v] of Object.entries(n.attrs)){
  if(k==="style"&&typeof v==="object"){props.style=Object.fromEntries(Object.entries(v).map(([p,val])=>[p.startsWith("--")?p:camel(p),val])) as CSSProperties;continue;}
  if(typeof v!=="string")continue;
  const name=mapping[k.toLowerCase()]??(k.startsWith("aria-")||k.startsWith("data-")?k:camel(k));
  if(name==="checked"){props.defaultChecked=true;continue;}if(name==="selected")continue;
  if(name==="value"&&["input","select"].includes(n.tag)){props.defaultValue=v;continue;}
  props[name]=bool.has(k)?true:v;
 }
 return createElement(n.tag,props,...(voids.has(n.tag)?[]:n.children.map((c,i)=>node(c,key+"."+i))));
}
export default function RecoveredPage({fixture}:{fixture:PageFixture}){return <><div data-recovered-page={fixture.route} className={fixture.bodyAttrs.class}>{fixture.tree.map((n,i)=>node(n,String(i)))}</div><RecoveredInteractions/></>;}
