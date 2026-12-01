/**
 * Minimal STORE-only (method 0) ZIP archive builder with UTF-8 filenames and CRC-32.
 * Ideal for already-compressed JPEG/PNG images with zero external dependencies.
 */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface ZipEntry {
  name: string;
  bytes: Uint8Array;
}

export function buildStoreZip(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const encoded = entries.map((e) => ({
    nameBytes: encoder.encode(e.name.replace(/^\/+/, "")),
    bytes: e.bytes,
    crc: crc32(e.bytes),
  }));

  let localTotal = 0;
  let centralTotal = 0;
  for (const e of encoded) {
    localTotal += 30 + e.nameBytes.length + e.bytes.length;
    centralTotal += 46 + e.nameBytes.length;
  }

  const out = new Uint8Array(localTotal + centralTotal + 22);
  const view = new DataView(out.buffer);

  const offsets: number[] = [];
  let pos = 0;

  // Local file headers + file data
  for (const e of encoded) {
    offsets.push(pos);
    view.setUint32(pos, 0x04034b50, true); // local header signature
    view.setUint16(pos + 4, 20, true); // version needed (2.0)
    view.setUint16(pos + 6, 0x0800, true); // UTF-8 filename flag
    view.setUint16(pos + 8, 0, true); // STORE method
    view.setUint16(pos + 10, 0, true); // mod time
    view.setUint16(pos + 12, 0x21, true); // mod date (1980-01-01)
    view.setUint32(pos + 14, e.crc, true);
    view.setUint32(pos + 18, e.bytes.length, true); // compressed size
    view.setUint32(pos + 22, e.bytes.length, true); // uncompressed size
    view.setUint16(pos + 26, e.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true); // extra length
    out.set(e.nameBytes, pos + 30);
    pos += 30 + e.nameBytes.length;
    out.set(e.bytes, pos);
    pos += e.bytes.length;
  }

  // Central directory headers
  const cdStart = pos;
  for (let i = 0; i < encoded.length; i++) {
    const e = encoded[i];
    view.setUint32(pos, 0x02014b50, true); // central dir signature
    view.setUint16(pos + 4, 20, true); // version made by
    view.setUint16(pos + 6, 20, true); // version needed
    view.setUint16(pos + 8, 0x0800, true); // UTF-8 flag
    view.setUint16(pos + 10, 0, true); // STORE
    view.setUint16(pos + 12, 0, true); // mod time
    view.setUint16(pos + 14, 0x21, true); // mod date
    view.setUint32(pos + 16, e.crc, true);
    view.setUint32(pos + 20, e.bytes.length, true);
    view.setUint32(pos + 24, e.bytes.length, true);
    view.setUint16(pos + 28, e.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true); // extra len
    view.setUint16(pos + 32, 0, true); // comment len
    view.setUint16(pos + 34, 0, true); // disk start
    view.setUint16(pos + 36, 0, true); // internal attrs
    view.setUint32(pos + 38, 0, true); // external attrs
    view.setUint32(pos + 42, offsets[i], true); // local header offset
    out.set(e.nameBytes, pos + 46);
    pos += 46 + e.nameBytes.length;
  }

  // End of central directory record
  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, encoded.length, true);
  view.setUint16(pos + 10, encoded.length, true);
  view.setUint32(pos + 12, centralTotal, true);
  view.setUint32(pos + 16, cdStart, true);
  view.setUint16(pos + 20, 0, true);

  return out;
}
