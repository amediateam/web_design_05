// The original root contains eight feature cards; ordering and original copy are HOLD.
const areas=["Color formats","Palettes","Color history","Color scales","Color inspection","Color picking","Design systems","Workflow"];
export default function FeatureGrid(){return <section id="features" className="feature-grid" aria-label="Feature recovery placeholders">{areas.map((name,i)=><article key={name}><span className="eyebrow">Area {i+1}</span><h2>{name}</h2><p>Original interface pending reconstruction.</p></article>)}</section>;}
