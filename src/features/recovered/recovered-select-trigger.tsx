"use client";
import {useState,useRef} from "react";
import type {ReactNode} from "react";
import type {IslandData} from "./fixture";
// Value-change contract from DocsSelect and BuyGroup. Native select is an explicit
// accessibility adapter; original Base UI popup/focus/animation parity remains HOLD.
export default function RecoveredSelectTrigger({island,children}:{island:IslandData;children:ReactNode}){
 const props=island.props;
 const [value,setValue]=useState(props?("current" in props?props.current:String(props.initial)):"");
 const ref=useRef<HTMLSelectElement>(null);
 if(!props)return <>{children}</>;
 const label="groups" in props?"Documentation page":"How many Macs";
 function change(next:string){
  if(!props||next===value)return;
  if("groups" in props){if(props.groups.some(g=>g.pages.some(p=>p.href===next)))window.location.assign(next);return;}
  const tier=props.tiers.find(t=>String(t.macs)===next);if(!tier)return;
  setValue(next);const macs=tier.macs;
  const root=ref.current?.closest("[data-recovered-island]");
  const buy=root?.querySelector("a");if(buy){buy.removeAttribute("href");buy.setAttribute("aria-disabled","true");const span=buy.querySelector("span");if(span)span.textContent="Buy for $"+tier.price;}
  document.dispatchEvent(new CustomEvent("tierselect",{detail:{macs}}));
  for(const el of document.querySelectorAll("[data-tier-macs]"))el.textContent=macs+" Mac"+(macs===1?"":"s");
  for(const el of document.querySelectorAll("[data-tier-price]"))el.textContent=String(tier.price);
  document.dispatchEvent(new CustomEvent("tierchange",{detail:{macs}}));
 }
 return <span className="recovered-select-trigger" style={{position:"relative",display:"inline-flex",alignItems:"stretch",maxWidth:"100%"}}>{children}<select ref={ref} aria-label={label} value={value} onChange={e=>change(e.target.value)} style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0,cursor:"pointer"}}>
 {"groups" in props?props.groups.map(g=><optgroup key={g.section} label={g.section}>{g.pages.map(p=><option key={p.href} value={p.href}>{p.title}</option>)}</optgroup>):props.tiers.map(t=><option key={t.macs} value={String(t.macs)}>{t.macs} Mac{t.macs===1?"":"s"} — ${t.price}</option>)}
 </select></span>;
}
