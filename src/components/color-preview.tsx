"use client";
import {useColorPreview} from "@/hooks/use-color-preview";
import PickerScene from "@/features/picker/picker-scene";
export default function ColorPreview(){const {hex,setHex,rgb,hsl,name}=useColorPreview();return <section aria-label="Independent color preview"><h2>Color preview</h2><PickerScene hex={hex} onPick={setHex}/><label>Choose a color <input type="color" value={hex} onChange={e=>setHex(e.target.value)}/></label><div className="swatch" style={{backgroundColor:hex}}/><output><span data-pick-hex>{hex}</span> · <span data-pick-name>{name}</span> · rgb({rgb.join(", ")}) · hsl({Math.round(hsl[0])}, {Math.round(hsl[1]*100)}%, {Math.round(hsl[2]*100)}%)</output><span data-pick-name className="sr-only">{name}</span></section>;}
