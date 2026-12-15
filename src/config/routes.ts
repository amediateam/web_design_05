// TODO: inferred from build — these routes are public-page observations or linked candidates, not recovered router definitions.
export const origin = "https://dabbit.app";
export const docs = {
  "getting-started":"Getting started", "keyboard-shortcuts":"Keyboard shortcuts",
  picker:"Picker", formats:"Formats", library:"Library", "menu-bar":"Menu bar",
  automation:"Automation", license:"License", backup:"Backup", updates:"Updates"
} as const;
export const pages = {changelog:"Changelog",privacy:"Privacy",terms:"Terms",refunds:"Refunds",support:"Support",renew:"Renew"} as const;
export function hasKey<T extends object>(obj:T,key:string):key is Extract<keyof T,string> { return Object.prototype.hasOwnProperty.call(obj,key); }
