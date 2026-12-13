// Convert Snow's original UDIM tiles into ordinary web textures. See docs/snow-character-source.md.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
const require=createRequire(import.meta.url),sharp=require('sharp');
const [source,output]=process.argv.slice(2);
if(!source||!output)throw Error('Usage: node prepare-snow-textures.mjs SOURCE_TEXTURE_DIRECTORY OUTPUT_DIRECTORY');
await mkdir(output,{recursive:true});
for(const kind of ['diffuse','roughness']){
 const tiles=await Promise.all([1001,1002,1003].map(async tile=>({input:await sharp(path.join(source,`skin_${kind}.${tile}.png`)).resize(1024,1024).toBuffer(),left:(tile-1001)*1024,top:0})));
 await sharp({create:{width:3072,height:1024,channels:3,background:'#888888'}}).composite(tiles).jpeg({quality:90}).toFile(path.join(output,`skin_${kind}.jpg`));
}
for(const name of ['eyes_diffuse','eyes_normal','hair_diffuse','hair_roughness','shirt_diffuse','shirt_roughness','shirt_normal'])await sharp(path.join(source,name+'.png')).resize({width:1024,withoutEnlargement:true}).jpeg({quality:90}).toFile(path.join(output,name+'.jpg'));
