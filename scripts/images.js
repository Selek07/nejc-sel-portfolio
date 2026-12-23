import sharp from 'sharp';                          // the tool that converts images
import { mkdirSync, readdirSync } from 'node:fs';   // Node's own file tools

const from = 'images/';                             // originals, never published
const to = 'public/assets/';                        // small copies for the site
mkdirSync(to, { recursive: true });                 // make the folder if it's missing

for (const file of readdirSync(from)) {             // go through every original
  if (!/\.(jpe?g|png|webp)$/i.test(file)) continue; // skip anything that isn't an image
  const name = file.replace(/\.\w+$/, '.webp');     // nv-hero.jpg -> nv-hero.webp
  const info = await sharp(from + file)             // open the original
    .rotate()                                       // turn it the right way up if needed
    .webp({ quality: 80 })                          // convert it; hidden data like GPS is left out
    .toFile(to + name);                             // save the small copy
  console.log(name, Math.round(info.size / 1024) + ' KB'); // show the new size
}