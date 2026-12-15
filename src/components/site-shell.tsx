import Link from "next/link";
import type {ReactNode} from "react";
import ThemeToggle from "@/features/theme/theme-toggle";
import {footerLinks} from "@/config/routes";
export default function SiteShell({children}:{children:ReactNode}) {return <><header><Link href="/">Recovery preview</Link><nav aria-label="Main"><Link href="/docs">Docs</Link><Link href="/changelog">Changelog</Link><ThemeToggle/></nav></header><main>{children}</main><footer>{Object.entries(footerLinks).map(([slug,label])=><Link key={slug} href={"/"+slug}>{label}</Link>)}</footer></>;}
