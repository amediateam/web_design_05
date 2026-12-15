import {readFixture} from "@/features/recovered/fixture";
import RecoveredPage from "@/features/recovered/recovered-page";
import {notFound} from "next/navigation";
import {pages,hasKey,origin} from "@/config/routes";
export function generateStaticParams(){return Object.keys(pages).map(slug=>({slug}));}
export default async function Info({params}:{params:Promise<{slug:string}>}){const {slug}=await params;if(!hasKey(pages,slug))notFound();const fixture=readFixture("/"+slug);if(fixture)return <RecoveredPage fixture={fixture}/>;return <><h1>{pages[slug]}</h1><p>Content recovery pending. Refer to the original for current terms and information.</p><a href={origin+"/"+slug}>Original page</a></>;}
