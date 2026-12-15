const paths=["/","/changelog","/privacy","/terms","/refunds","/support",...["getting-started","keyboard-shortcuts","picker","formats","color-dock","color-management","menu-bar","library","generator","exporting","figma-plugin","automation","license","backup","updates"].map(x=>"/docs/"+x)];
for(const p of paths){const r=await fetch("http://localhost:3000"+p);if(r.status!==200)throw Error(p+" "+r.status);await r.text();}
for(const [from,to] of [["/docs","/docs/getting-started"],["/renew","/docs/updates"]]){const d=await fetch("http://localhost:3000"+from,{redirect:"manual"});if(![307,308].includes(d.status)||d.headers.get("location")!==to)throw Error(from+" redirect");}
for(const p of ["/not-a-real-route","/docs/not-a-real-route"]){const r=await fetch("http://localhost:3000"+p);if(r.status!==404)throw Error(p+" "+r.status);}
console.log("ROUTE_SMOKE "+JSON.stringify({pages:paths.length,redirect:2,notFound:2}));
