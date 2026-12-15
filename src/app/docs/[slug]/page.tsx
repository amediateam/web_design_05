import {readFixture} from "@/features/recovered/fixture";
import RecoveredPage from "@/features/recovered/recovered-page";
import {notFound} from "next/navigation";
import {docs,hasKey,origin} from "@/config/routes";
export function generateStaticParams(){return Object.keys(docs).map(slug=>({slug}));}
export default async function Doc({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!hasKey(docs,slug))notFound();const fixture=readFixture("/docs/"+slug);if(fixture)return <RecoveredPage fixture={fixture}/>;return <><h1>{docs[slug]}</h1><p>Documentation recovery pending.</p><a href={origin+"/docs/"+slug}>Original documentation</a></>;}
