export type Theme="light"|"dark";
export const THEME_KEY="theme";
export const THEME_EVENT="themechange";
export const SYSTEM_THEME_QUERY="(prefers-color-scheme: dark)";
export function parseTheme(value:unknown):Theme|null{return value==="dark"||value==="light"?value:null;}
export function resolveTheme(choice:Theme|null,systemDark:boolean):Theme{return choice??(systemDark?"dark":"light");}
export function oppositeTheme(value:Theme):Theme{return value==="dark"?"light":"dark";}
