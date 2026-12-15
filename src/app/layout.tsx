import type { Metadata,Viewport } from "next";
import type { ReactNode } from "react";
import SiteShell from "@/components/site-shell";
import "./globals.css";
export const metadata: Metadata = { title:"Dabbit recovery preview",robots:{index:false,follow:false} };
export const viewport:Viewport={themeColor:"#f7f6f4"};
export default function RootLayout({children}:{children:ReactNode}) {return <html lang="en" suppressHydrationWarning><body><SiteShell>{children}</SiteShell></body></html>;}
