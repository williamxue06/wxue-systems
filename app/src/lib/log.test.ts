import { describe,it,expect } from "vitest";
import {validate,readEntries,persist,lastFor} from "./log";
const entry={id:"one",exercise:"Cable lateral raise",weightLb:17.5,reps:10,createdAt:"2026-11-19T18:00:00.000Z"};
describe("validation",()=>{
 it("S1: accepts a weight of 0 and a weight with two decimals",()=>{expect(validate("Push up","0","12")).toEqual({});expect(validate("Raise","17.5","10")).toEqual({});});
 it("S1: returns an error for each missing or invalid field (blank exercise, out-of-range weight, fractional reps)",()=>{expect(Object.keys(validate(" ","-1","1.5"))).toHaveLength(3);expect(validate("Raise","","0")).toHaveProperty("weight");expect(validate("Raise","1.234","1001")).toHaveProperty("reps");});
});
describe("storage",()=>{
 it("S1/S3: keeps two identical sets as separate entries after saving and reloading",()=>{let raw:string|null=null;persist({setItem:(_k,v)=>{raw=v;}},[entry,{...entry,id:"two"}]);expect(readEntries(raw)).toHaveLength(2);expect(readEntries(raw)[0]).toEqual(entry);});
 it("S3: refuses to load saved data that cannot be read",()=>{expect(()=>readEntries("bad")).toThrow();expect(()=>readEntries(JSON.stringify({version:1,entries:[{...entry,reps:-1}]}))).toThrow();});
 it("S3: reports a storage-full error on save so the app cannot claim success",()=>{expect(()=>persist({setItem:()=>{throw new Error("full");}},[entry])).toThrow("full");});
 it("S2: lists saved entries newest first, and none when storage is empty",()=>{expect(readEntries(null)).toEqual([]);expect(readEntries(JSON.stringify({version:1,entries:[entry,{...entry,id:"two",createdAt:"2026-11-20T18:00:00.000Z"}]}))[0].id).toBe("two");});
});
describe("last time",()=>{
 const older={...entry,id:"old",weightLb:15,reps:12,createdAt:"2026-11-12T18:00:00.000Z"};
 const other={...entry,id:"press",exercise:"Dumbbell chest press",weightLb:55,reps:8,createdAt:"2026-11-25T18:00:00.000Z"};
 it("S5: finds the newest matching set, ignoring capital letters and leading/trailing spaces",()=>{expect(lastFor([older,other,entry],"  cable LATERAL raise ")?.id).toBe("one");});
 it("S5: shows no Last time for a blank exercise or one never logged",()=>{expect(lastFor([entry],"  ")).toBeUndefined();expect(lastFor([entry],"Squat")).toBeUndefined();});
});
