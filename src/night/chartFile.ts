import type { Chart } from './instrument'

export function isChart(value: unknown): value is Chart {
  const chart = value as Partial<Chart> | null
  return typeof chart?.title === 'string' && chart.title.length <= 40 &&
    Array.isArray(chart.points) && chart.points.length <= 24 &&
    chart.points.every(p => Array.isArray(p) && p.length === 2 &&
      p.every(n => typeof n === 'number' && n >= 0 && n <= 1))
}

// A plain UTF-8 iTXt chunk lets the picture double as editable sheet music.
// Keep it right after IHDR. The desk need only read the first few KiB, and
// never decodes an uploaded image or treats any of the text as markup.
const header = new TextEncoder().encode('iTXtElsewhere.v1\0\0\0\0\0')
const start = 33 // PNG signature and 13-byte IHDR with length, type and CRC

function checksum(bytes: Uint8Array) {
  let crc = -1
  for (const byte of bytes) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0)
  }
  return (crc ^ -1) >>> 0
}

export function printScore(image: Blob, chart: Chart) {
  const text = new TextEncoder().encode(JSON.stringify(chart))
  const chunk = new Uint8Array(4 + header.length + text.length + 4)
  chunk.set(header, 4)
  chunk.set(text, header.length + 4)
  const data = new DataView(chunk.buffer)
  data.setUint32(0, header.length - 4 + text.length)
  data.setUint32(chunk.length - 4, checksum(chunk.subarray(4, -4)))
  return new Blob([image.slice(0, start), chunk, image.slice(start)], { type: 'image/png' })
}

export async function readScore(file: File): Promise<Chart | undefined> {
  const bytes = new Uint8Array(await file.slice(0, 4096).arrayBuffer())
  const data = new DataView(bytes.buffer)
  if (bytes.length < start + 12 || data.getUint32(0) !== 0x89504e47 || data.getUint32(4) !== 0x0d0a1a0a) return
  const end = start + 8 + data.getUint32(start)
  if (end + 4 > bytes.length || !header.every((n, i) => bytes[start + 4 + i] === n)) return
  if (data.getUint32(end) !== checksum(bytes.subarray(start + 4, end))) return
  const text = new TextDecoder().decode(bytes.subarray(start + 4 + header.length, end))
  const chart: unknown = JSON.parse(text)
  if (isChart(chart)) return { title: chart.title, points: chart.points }
}
