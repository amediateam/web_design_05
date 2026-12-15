"use client";
import {useState} from "react";
import {parseHex,rgbToHsl} from "@/features/picker/engine/color-math";
export function useColorPreview(){const [hex,setHex]=useState("#b5a7cc");const rgb=parseHex(hex);return {hex,setHex,rgb,hsl:rgbToHsl(rgb)};}
