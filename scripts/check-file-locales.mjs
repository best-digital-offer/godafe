// Run after build. Verify static localized file pages, metadata, reciprocity and sitemap.
import { readFile, readdir } from "node:fs/promises";
import {fileLanguages,filePath,fileText} from "../src/fileLocales.mjs";
import assert from "node:assert/strict";
const root="dist",slugs=(await readdir(root+"/file-tools",{withFileTypes:true})).filter(x=>x.isDirectory()).map(x=>x.name);
assert.equal(slugs.length,157);assert.equal(fileLanguages.length,16);
const sitemap=await readFile(root+"/sitemap.xml","utf8");
const sample=await readFile(root+"/file-tools/index.html","utf8");
const origin=new URL(sample.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;
assert.equal(origin,"https://www.godafe.com");
let checked=0;
for(const locale of fileLanguages)for(const slug of ["",...slugs]){
 const page=filePath(slug,locale),src=await readFile(root+page+"index.html","utf8");
 assert(src.includes(`<html lang="${locale}"`),page+" lang");
 if(locale==="ar")assert(src.includes('dir="rtl"'),page+" RTL");
 assert(src.includes(`<link rel="canonical" href="${origin+page}"`),page+" canonical");
 assert(src.includes(`<loc>${origin+page}</loc>`)?true:sitemap.includes(`<loc>${origin+page}</loc>`),page+" sitemap");
 for(const lang of [...fileLanguages,"x-default"]){
   assert(src.includes(`hreflang="${lang}" href="${origin+filePath(slug,lang==="x-default"?"en":lang)}"`),page+" hreflang "+lang);
 }
 assert(!src.includes("dedicated conversion engine is not installed"),page+" stale placeholder");
 assert(src.includes(slug?fileText(locale).available:fileText(locale).hubTitle),page+" visible translation");
 assert(src.includes('content="index,follow,max-image-preview:large"')&&!/noindex/i.test(src.match(/<meta name="robots"[^>]*>/)?.[0]??""),page+" robot policy");
 checked++;
}
console.log(`Verified ${checked} localized file pages and directories.`);
