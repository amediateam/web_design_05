const paths=["/","/changelog","/privacy","/terms","/refunds","/support","/renew",...["getting-started","keyboard-shortcuts","picker","formats","color-dock","color-management","menu-bar","library","generator","exporting","figma-plugin","automation","license","backup","updates"].map(x=>"/docs/"+x)];
for(const p of paths){const r=await fetch("http://localhost:3000"+p);if(r.status!==200)throw Error(p+" "+r.status);await r.text();}
const d=await fetch("http://localhost:3000/docs",{redirect:"manual"});if(![307,308].includes(d.status)||d.headers.get("location")!=="/docs/getting-started")throw Error("docs redirect");
for(const p of ["/not-a-real-route","/docs/not-a-real-route"]){const r=await fetch("http://localhost:3000"+p);if(r.status!==404)throw Error(p+" "+r.status);}
console.log("ROUTE_SMOKE "+JSON.stringify({pages:paths.length,redirect:1,notFound:2}));
