import { readFile, writeFile } from "node:fs/promises"
import sharp from "sharp"

const ink = { r: 0x14, g: 0x23, b: 0x14, alpha: 1 }

async function squareIcon(svgPath, size) {
  const pad = Math.round(size * 0.12)
  const inner = size - pad * 2
  const logo = await sharp(await readFile(svgPath), { density: 384 })
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer()

  return sharp({
    create: { width: size, height: size, channels: 4, background: ink },
  })
    .composite([{ input: logo, gravity: "centre" }])
    .png()
    .toBuffer()
}

function faviconIco(pngs) {
  const count = pngs.length
  let offset = 6 + count * 16
  const entries = pngs.map(({ size, buffer }) => {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(buffer.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += buffer.length
    return entry
  })
  const dir = Buffer.alloc(6)
  dir.writeUInt16LE(0, 0)
  dir.writeUInt16LE(1, 2)
  dir.writeUInt16LE(count, 4)
  return Buffer.concat([dir, ...entries, ...pngs.map(({ buffer }) => buffer)])
}

async function openGraph() {
  const width = 1200
  const height = 630
  const pad = Math.round(height * 0.12)
  const logo = await sharp(await readFile("public/brand/oliant-stacked-on-dark.svg"), { density: 240 })
    .resize({
      height: height - pad * 2,
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer()

  await sharp({
    create: { width, height, channels: 4, background: ink },
  })
    .composite([{ input: logo, gravity: "centre" }])
    .png()
    .toFile("app/opengraph-image.png")
}

const isotype = "public/brand/oliant-isotype-white.svg"
const sizes = [16, 32, 48]
const icons = []

for (const size of sizes) {
  const buffer = await squareIcon(isotype, size)
  icons.push({ size, buffer })
}

await writeFile("app/favicon.ico", faviconIco(icons))
await writeFile("app/icon.png", icons.find((icon) => icon.size === 48).buffer)
await writeFile("app/apple-icon.png", await squareIcon(isotype, 180))
await openGraph()

console.log("Wrote app/favicon.ico (16, 32, 48), app/icon.png (48), app/apple-icon.png (180), app/opengraph-image.png")
