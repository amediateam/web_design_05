// Public route inventory, not recovered router implementation.
export const origin = "https://dabbit.app";
export const docs = {
  "getting-started":"Getting started", "keyboard-shortcuts":"Keyboard shortcuts",
  picker:"Picker", formats:"Formats", "color-dock":"Color Dock", "color-management":"Color management", "menu-bar":"Menu bar",
  library:"Library",generator:"Generator",exporting:"Exporting","figma-plugin":"Figma plugin",automation:"Automation", license:"License", backup:"Backup", updates:"Updates"
} as const;
export const pages = {changelog:"Changelog",privacy:"Privacy",terms:"Terms",refunds:"Refunds",support:"Support"} as const;
export const footerLinks={...pages,renew:"Renew"} as const;
export function hasKey<T extends object>(obj:T,key:string):key is Extract<keyof T,string> { return Object.prototype.hasOwnProperty.call(obj,key); }
