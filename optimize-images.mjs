import sharp from "sharp";
import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

const dir = path.resolve("assets/img");
const MAX_W = 1600;
const Q = 80;

const files = (await readdir(dir)).filter(f => /\.(jpe?g|png)$/i.test(f));
let before = 0, after = 0;

for (const f of files) {
  const src = path.join(dir, f);
  const out = path.join(dir, f.replace(/\.(jpe?g|png)$/i, ".webp"));
  const sBefore = (await stat(src)).size;
  before += sBefore;

  const img = sharp(src);
  const meta = await img.metadata();
  const pipeline = img.rotate();
  if (meta.width > MAX_W) pipeline.resize({ width: MAX_W });
  await pipeline.webp({ quality: Q, effort: 5 }).toFile(out);

  const sAfter = (await stat(out)).size;
  after += sAfter;
  await unlink(src); // remove original (webp has full modern browser support)
  console.log(`${f} → ${path.basename(out)}  ${(sBefore/1024|0)}KB → ${(sAfter/1024|0)}KB`);
}

console.log(`\nTOTAL: ${(before/1024/1024).toFixed(1)}MB → ${(after/1024/1024).toFixed(1)}MB  (${files.length} files, -${(100-after/before*100).toFixed(0)}%)`);
