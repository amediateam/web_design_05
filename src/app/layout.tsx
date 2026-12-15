import type { Metadata,Viewport } from "next";
import type { ReactNode } from "react";
import SiteShell from "@/components/site-shell";
import "./globals.css";
import {recoveryEnabled} from "@/features/recovered/fixture";
export const metadata: Metadata = { title:"Dabbit recovery preview",robots:{index:false,follow:false} };
export const viewport:Viewport={themeColor:"#f7f6f4"};
export default function RootLayout({children}:{children:ReactNode}) {const recovered=recoveryEnabled();return <html lang="en" suppressHydrationWarning data-recovered-ui={recovered?"true":undefined}><head>{recovered&&<link rel="stylesheet" href="/recovered-v42/design.css"/>}</head><body>{recovered?children:<SiteShell>{children}</SiteShell>}</body></html>;}
