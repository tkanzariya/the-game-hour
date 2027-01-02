/**
 * Prepare the built-in photos for the public site. Run after adding or replacing a photo in src/assets/images:
 *   npm run assets:photos
 * Writes a 720px copy of each for phones (src/assets/images-sm), every photo's size (src/data/photo-sizes.json)
 * and which files hold the same picture (src/data/photo-twins.json), so a gallery never shows one twice.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const from = path.join(root, 'src/assets/images')
const to = path.join(root, 'src/assets/images-sm')
const sizes = {}
const twins = {}
const fingerprints = []

/** Which pixels are darker than their right-hand neighbour in a 17x16 version: the same for any copy of a picture. */
async function fingerprint(image) {
  const pixels = await image
    .clone()
    .greyscale()
    .resize(17, 16, { fit: 'fill' })
    .raw()
    .toBuffer()
  return Array.from({ length: 256 }, (_, i) => {
    const at = Math.floor(i / 16) * 17 + (i % 16)
    return pixels[at] < pixels[at + 1]
  })
}

const files = ['gallery', 'homepage', 'services'].flatMap((dir) =>
  fs
    .readdirSync(path.join(from, dir), { recursive: true })
    .map((name) => `${dir}/${String(name).replace(/\\/g, '/')}`)
    .filter((name) => name.endsWith('.webp')),
)

for (const name of files.sort()) {
  const image = sharp(path.join(from, name))
  const { width, height } = await image.metadata()
  sizes[name] = [width, height]

  const print = await fingerprint(image)
  const twin = fingerprints.find(
    (other) => other.print.filter((bit, i) => bit !== print[i]).length <= 20,
  )
  if (twin) twins[name] = twin.name
  else fingerprints.push({ name, print })

  if (width <= 800) continue
  const out = path.join(to, name)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  await image.resize({ width: 720 }).webp({ quality: 74 }).toFile(out)
}

fs.writeFileSync(
  path.join(root, 'src/data/photo-sizes.json'),
  `${JSON.stringify(sizes, null, 2).replace(/\[\s+(\d+),\s+(\d+)\s+\]/g, '[$1, $2]')}\n`,
)
fs.writeFileSync(
  path.join(root, 'src/data/photo-twins.json'),
  `${JSON.stringify(twins, null, 2)}\n`,
)
console.log(`photo-variants: ${files.length} photos`)
