import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { build } from 'esbuild';

/** Opt-in private build; never ship the experimental engine in default docs artifacts. */
export async function buildGraphicsPreviews({root,outRoot,channel,framework,pages,styles}) {
  if (process.env.VYRNFORGE_PRIVATE_GRAPHICS_PREVIEW !== '1') return;
  const packageRoot=path.join(root,'packages/graphics');
  if(framework==='native-web')execFileSync(process.execPath,[path.join(packageRoot,'build.mjs')],{cwd:packageRoot,stdio:'inherit'});
  const manifest=JSON.parse(await readFile(path.join(packageRoot,'package.json'),'utf8'));
  const alias=Object.fromEntries(Object.entries(manifest.exports).filter(([key])=>key!=='.').map(([key,value])=>[manifest.name+'/'+key.slice(2),path.resolve(packageRoot,value.import)]));
  for(const page of pages.filter(p=>p.exampleRoute)){
    const dir=path.join(outRoot,channel,framework,page.exampleRoute);
    await mkdir(dir,{recursive:true});
    const asset='graphics-'+framework+'-'+page.id+'.js';
    await build({entryPoints:[path.join(root,page.sourcePath)],bundle:true,platform:'browser',format:'iife',target:'es2022',jsx:'automatic',loader:{'.css':'empty'},alias,outfile:path.join(dir,asset),logLevel:'silent'});
    const css=styles.map(style=>'<link rel="stylesheet" href="'+path.relative(dir,path.join(outRoot,style.replace(/^\//,''))).split(path.sep).join('/')+'">').join('');
    await writeFile(path.join(dir,'index.html'),'<!doctype html><html lang="en" data-vf-theme="light" data-vf-density="comfortable"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+page.title+' private preview</title>'+css+'</head><body><main id="graphics-preview" style="padding:1rem"></main><script defer src="./'+asset+'"></script></body></html>');
  }
}
