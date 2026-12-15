import fs from "node:fs";
import crypto from "node:crypto";
import ts from "typescript";
const root=".recovery",manifest=JSON.parse(fs.readFileSync("docs/V41_EXPANDED_MODULES.json","utf8"));
const entries=manifest.modules||manifest.newModules;const report=JSON.parse(fs.readFileSync(root+"/report.json","utf8"));
for(const row of entries.filter(r=>r.status===200)){
 const url="https://dabbit.app"+row.path,res=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(20000)});if(!res.ok)throw Error(url);
 const bytes=Buffer.from(await res.arrayBuffer()),sha256=crypto.createHash("sha256").update(bytes).digest("hex");if(sha256!==row.digest)throw Error("digest drift "+row.path);
 const local_raw_file=sha256+".bin";fs.writeFileSync(root+"/raw/"+local_raw_file,bytes);
 if(!report.resources.some(r=>r.final_url===url))report.resources.push({url,final_url:url,kind:"asset",status:200,content_type:"text/javascript",bytes:bytes.length,sha256,local_raw_file});
}
fs.writeFileSync(root+"/report.json",JSON.stringify(report,null,2));
console.log("V42_EXPANDED "+JSON.stringify({added:entries.filter(r=>r.status===200).length,total:report.resources.filter(r=>r.status===200&&/\.js$/.test(new URL(r.final_url).pathname)).length}));
