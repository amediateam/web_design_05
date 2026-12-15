import {readFixture} from "@/features/recovered/fixture";
import RecoveredPage from "@/features/recovered/recovered-page";
import ColorPreview from "@/components/color-preview";
import FeatureGrid from "@/features/landing/feature-grid";
import Faq from "@/features/faq/faq";
import {origin} from "@/config/routes";
// Topology based on observed root landmarks; content and geometry remain HOLD.
export default function Home(){const fixture=readFixture("/");if(fixture)return <RecoveredPage fixture={fixture}/>;return <>
<p className="eyebrow">Recovery workspace · V3 · independent preview</p>
<section data-hero className="recovery-section hero-preview two-column"><div><h1>Color tool web preview</h1><p>Migration scaffold, not the recovered native application or production design.</p><a href={origin}>Original website</a></div><div data-scene><ColorPreview/></div></section>
<FeatureGrid/>
<section id="figma" className="recovery-section"><h2>Figma integration</h2><div className="figma-grid">{["Color workflow","Palette workflow","Design workflow"].map(name=><article key={name}><h3>{name}</h3><p>Original demonstration pending.</p></article>)}</div></section>
<section id="details" className="recovery-section"><h2>Details</h2><p>Original content pending.</p></section>
<section id="pricing" className="recovery-section two-column"><h2>Pricing</h2><p>Checkout and commercial terms are not implemented. <a href={origin+"#pricing"}>Current information on original site</a>.</p></section>
<Faq/>
<section id="closing" className="recovery-section"><h2>Recovery preview</h2><p>Original scene and animation pending.</p></section>
</>;}
