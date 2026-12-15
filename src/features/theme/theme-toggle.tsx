"use client";
import {useTheme} from "@/hooks/use-theme";
export default function ThemeToggle(){
 const {theme,toggle}=useTheme();
 return <button type="button" data-theme-toggle aria-label={theme==="dark"?"Switch to light theme":"Switch to dark theme"} onClick={toggle}>{theme==="dark"?"Light":"Dark"} theme</button>;
}
