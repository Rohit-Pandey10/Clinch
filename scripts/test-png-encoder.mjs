// Test raw RGB/RGBA to PNG encoder with uncompressed DEFLATE blocks

function adler32(buf) {
  let a = 1;
  let b = 0;
  for (let i = 0; i < buf.length; i++) {
    a = (a + buf[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    let byte = buf[i];
    for (let j = 0; j < 8; j++) {
      const bit = (crc ^ byte) & 1;
      crc = (crc >>> 1) ^ (bit ? 0xedb88320 : 0);
      byte = byte >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function encodeRawToPng(width, height, rgbaBytes) {
  // Scanlines with filter byte 0
  const stride = width * 4;
  const rawScanlines = new Uint8Array(height * (stride + 1));
  let destOffset = 0;
  let srcOffset = 0;

  for (let y = 0; y < height; y++) {
    rawScanlines[destOffset++] = 0; // Filter: None
    rawScanlines.set(rgbaBytes.subarray(srcOffset, srcOffset + stride), destOffset);
    destOffset += stride;
    srcOffset += stride;
  }

  // Deflate uncompressed blocks
  const maxBlockLen = 65535;
  const numBlocks = Math.ceil(rawScanlines.length / maxBlockLen);
  const zlibHeaderLen = 2;
  const blockOverhead = 5;
  const adlerLen = 4;
  const totalDeflateLen = zlibHeaderLen + numBlocks * blockOverhead + rawScanlines.length + adlerLen;

  const zlibBuf = new Uint8Array(totalDeflateLen);
  zlibBuf[0] = 0x78;
  zlibBuf[1] = 0x01; // No compression / low compression
  let zOffset = 2;

  let bytesLeft = rawScanlines.length;
  let rawOffset = 0;

  while (bytesLeft > 0) {
    const blockLen = Math.min(bytesLeft, maxBlockLen);
    const isFinal = bytesLeft <= maxBlockLen ? 1 : 0;

    zlibBuf[zOffset++] = isFinal; // BFINAL=isFinal, BTYPE=00
    zlibBuf[zOffset++] = blockLen & 0xff;
    zlibBuf[zOffset++] = (blockLen >>> 8) & 0xff;
    const nlen = ~blockLen & 0xffff;
    zlibBuf[zOffset++] = nlen & 0xff;
    zlibBuf[zOffset++] = (nlen >>> 8) & 0xff;

    zlibBuf.set(rawScanlines.subarray(rawOffset, rawOffset + blockLen), zOffset);
    zOffset += blockLen;
    rawOffset += blockLen;
    bytesLeft -= blockLen;
  }

  // Adler32
  const adler = adler32(rawScanlines);
  zlibBuf[zOffset++] = (adler >>> 24) & 0xff;
  zlibBuf[zOffset++] = (adler >>> 16) & 0xff;
  zlibBuf[zOffset++] = (adler >>> 8) & 0xff;
  zlibBuf[zOffset++] = adler & 0xff;

  // Build PNG chunks
  // 1. Signature
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];

  // 2. IHDR Chunk (13 bytes)
  const ihdrData = new Uint8Array(13);
  ihdrData[0] = (width >>> 24) & 0xff;
  ihdrData[1] = (width >>> 16) & 0xff;
  ihdrData[2] = (width >>> 8) & 0xff;
  ihdrData[3] = width & 0xff;
  ihdrData[4] = (height >>> 24) & 0xff;
  ihdrData[5] = (height >>> 16) & 0xff;
  ihdrData[6] = (height >>> 8) & 0xff;
  ihdrData[7] = height & 0xff;
  ihdrData[8] = 8; // Bit depth
  ihdrData[9] = 6; // Color type: RGBA (6)
  ihdrData[10] = 0; // Compression
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Interlace

  const makeChunk = (typeStr, data) => {
    const chunk = new Uint8Array(4 + 4 + data.length + 4);
    const len = data.length;
    chunk[0] = (len >>> 24) & 0xff;
    chunk[1] = (len >>> 16) & 0xff;
    chunk[2] = (len >>> 8) & 0xff;
    chunk[3] = len & 0xff;
    for (let i = 0; i < 4; i++) chunk[4 + i] = typeStr.charCodeAt(i);
    chunk.set(data, 8);

    const crcBuf = chunk.subarray(4, 8 + data.length);
    const crc = crc32(crcBuf);
    const offset = 8 + data.length;
    chunk[offset] = (crc >>> 24) & 0xff;
    chunk[offset + 1] = (crc >>> 16) & 0xff;
    chunk[offset + 2] = (crc >>> 8) & 0xff;
    chunk[offset + 3] = crc & 0xff;
    return chunk;
  };

  const ihdrChunk = makeChunk('IHDR', ihdrData);
  const idatChunk = makeChunk('IDAT', zlibBuf.subarray(0, zOffset));
  const iendChunk = makeChunk('IEND', new Uint8Array(0));

  const totalLen = signature.length + ihdrChunk.length + idatChunk.length + iendChunk.length;
  const png = new Uint8Array(totalLen);
  let p = 0;
  png.set(signature, p);
  p += signature.length;
  png.set(ihdrChunk, p);
  p += ihdrChunk.length;
  png.set(idatChunk, p);
  p += idatChunk.length;
  png.set(iendChunk, p);

  return png;
}

// Quick verification
const testRgba = new Uint8Array(4 * 4 * 4); // 4x4 red image
for (let i = 0; i < 16; i++) {
  testRgba[i * 4] = 255;
  testRgba[i * 4 + 1] = 0;
  testRgba[i * 4 + 2] = 0;
  testRgba[i * 4 + 3] = 255;
}

const png = encodeRawToPng(4, 4, testRgba);
console.log('Generated PNG header bytes:', Array.from(png.subarray(0, 16)).map(b => b.toString(16)).join(' '));
console.log('Total PNG length:', png.length);

