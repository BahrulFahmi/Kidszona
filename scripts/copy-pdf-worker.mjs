// Salin worker pdf.js (build legacy: kompatibel browser HP lama) ke public/ agar versinya
// selalu sama dengan paket terpasang, plus pembungkus yang memasang polyfill dulu.
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const src = join(dirname(require.resolve("pdfjs-dist/package.json")), "legacy", "build", "pdf.worker.min.mjs");
mkdirSync("public", { recursive: true });
copyFileSync(src, join("public", "pdf.worker.min.mjs"));

// Polyfill untuk Safari < 17.4 / Chrome < 119 (Promise.withResolvers, URL.parse)
writeFileSync(
  join("public", "pdf.polyfills.mjs"),
  `if(typeof Promise.withResolvers!=="function"){Promise.withResolvers=function(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return{promise,resolve,reject}}}
if(typeof URL.parse!=="function"){URL.parse=function(u,b){try{return new URL(u,b)}catch(e){return null}}}
if(typeof URL.canParse!=="function"){URL.canParse=function(u,b){return URL.parse(u,b)!==null}}
`,
);
writeFileSync(join("public", "pdf.worker.compat.mjs"), `import "./pdf.polyfills.mjs";\nimport "./pdf.worker.min.mjs";\n`);
console.log("worker pdf.js (legacy + polyfill) disalin ke public/");
