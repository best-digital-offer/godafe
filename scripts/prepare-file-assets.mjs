import {mkdir,copyFile} from "node:fs/promises";
const to="public/file-engine-assets";
await mkdir(to,{recursive:true});
for (const [from,name] of [
 ["node_modules/tesseract.js/dist/worker.min.js","worker.min.js"],
 ["node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js","tesseract-core-lstm.wasm.js"],
 ["node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz","eng.traineddata.gz"],
 ["node_modules/@jsquash/avif/codec/enc/avif_enc.wasm","avif_enc.wasm"],
]) await copyFile(from,to+"/"+name);
