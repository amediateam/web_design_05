import Link from "next/link";
import type {ReactNode} from "react";
import {pages} from "@/config/routes";
export default function SiteShell({children}:{children:ReactNode}) {return <><header><Link href="/">Recovery preview</Link><nav aria-label="Main"><Link href="/docs">Docs</Link><Link href="/changelog">Changelog</Link></nav></header><main>{children}</main><footer>{Object.entries(pages).map(([slug,label])=><Link key={slug} href={"/"+slug}>{label}</Link>)}</footer></>;}
