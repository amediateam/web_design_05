import {recoveryEnabled} from "@/features/recovered/fixture";
import Link from "next/link";
import type {ReactNode} from "react";
import {docs} from "@/config/routes";
// TODO: inferred from build — navigation layout is independent, not recovered CSS or DOM.
export default function DocsLayout({children}:{children:ReactNode}){if(recoveryEnabled())return <>{children}</>;return <div className="docs-layout"><aside><nav aria-label="Documentation">{Object.entries(docs).map(([slug,title])=><Link key={slug} href={"/docs/"+slug}>{title}</Link>)}</nav></aside><article>{children}</article></div>;}
