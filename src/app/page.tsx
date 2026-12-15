import ColorPreview from "@/components/color-preview";
import {origin} from "@/config/routes";
// TODO: inferred from build — independent neutral placeholder; original visuals and interactions not recovered.
export default function Home(){return <><p className="eyebrow">Recovery workspace · V1</p><h1>Color tool web preview</h1><p>This is a migration scaffold, not the native app or a recovered production page.</p><ColorPreview/><section><h2>Observed feature areas</h2><p>Color formats, palettes, scales, history, contrast and Figma integration.</p><a href={origin}>View original website</a></section></>;}
