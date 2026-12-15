"use client";
import {useColorPreview} from "@/hooks/use-color-preview";
export default function ColorPreview(){const {hex,setHex,rgb}=useColorPreview();return <section aria-label="Independent color preview"><h2>Color preview</h2><label>Choose a color <input type="color" value={hex} onChange={e=>setHex(e.target.value)}/></label><div className="swatch" style={{backgroundColor:hex}}/><output>{hex} · rgb({rgb.join(", ")})</output></section>;}
