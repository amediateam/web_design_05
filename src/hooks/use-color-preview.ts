"use client";
import {useEffect,useRef,useState} from "react";
import {parseHex,rgbToHsl} from "@/features/picker/engine/color-math";
import {DEFAULT_PICK,createPickPublisher,pickName} from "@/features/picker/engine/pick-publisher";
export function useColorPreview(){
 const [hex,setHex]=useState(DEFAULT_PICK);
 const publisher=useRef<ReturnType<typeof createPickPublisher>|null>(null);
 useEffect(()=>{publisher.current??=createPickPublisher(document);publisher.current(hex);},[hex]);
 const rgb=parseHex(hex);return {hex,setHex,rgb,hsl:rgbToHsl(rgb),name:pickName(hex)};
}
