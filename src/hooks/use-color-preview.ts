"use client";
import {useState} from "react";
import {hexToRgb} from "@/lib/colors";
export function useColorPreview(){const [hex,setHex]=useState("#b5a7cc");return {hex,setHex,rgb:hexToRgb(hex)};}
