import fs from "node:fs";
import crypto from "node:crypto";
import vm from "node:vm";
import ts from "typescript";
import assert from "node:assert/strict";
import {createPickPublisher,DEFAULT_PICK} from "../src/features/picker/engine/pick-publisher";
const raw=fs.readFileSync(".recovery/ast-input/pick.9yD0TVrX.js");
const digest=crypto.createHash("sha256").update(raw).digest("hex");
assert.equal(digest,"b1e6c31129456057c08b57cf6f95b1723065ad38d30759f7796c26f98e090660","Original digest changed; manual review required");
const js=ts.transpileModule(raw.toString("utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
const ctx=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
const fixture=`const writes=[];const values={hex:[{textContent:""},{textContent:""}],name:[{textContent:""},{textContent:""}]};const document={documentElement:{style:{setProperty:(k,v)=>writes.push([k,v])}},querySelectorAll:s=>s==="[data-pick-hex]"?values.hex:values.name};const exports={};`;
vm.runInContext(fixture+js,ctx,{timeout:1000});
const sequence=[DEFAULT_PICK,DEFAULT_PICK,"#123456","#ABCDEF","#abcdef","#000000","#ffffff","#ffffff"];
const results=[];
const writes:string[][]=[];const values={hex:[{textContent:""},{textContent:""}],name:[{textContent:""},{textContent:""}]};
const local=createPickPublisher({documentElement:{style:{setProperty:(k,v)=>writes.push([k,v])}},querySelectorAll:s=>s==="[data-pick-hex]"?values.hex:values.name});
for(const hex of sequence){
 ctx.input=hex;
 const observed=JSON.parse(vm.runInContext("exports.t(input); JSON.stringify({writes,values})",ctx,{timeout:1000}));
 local(hex);
 const expected={writes:structuredClone(writes),values:structuredClone(values)};
 assert.deepEqual(expected,observed);
 results.push({hex,writes:writes.length,hexOutputs:values.hex.map(x=>x.textContent),nameOutputs:values.name.map(x=>x.textContent)});
}
fs.writeFileSync(".recovery/v3-pick-oracle.json",JSON.stringify({digest,comparisons:results,scope:"DOM outputs and duplicate suppression only"},null,2));
console.log("V3_PICK_ORACLE "+JSON.stringify({digest,cases:results.length,passed:results.length,scope:"DOM and CSS writes"}));
