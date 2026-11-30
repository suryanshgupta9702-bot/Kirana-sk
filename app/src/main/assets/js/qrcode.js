/**
 * Offline QR Code Generator (Pure JS, zero dependencies)
 * Supports QR Versions 1-10 in Byte Mode (ECC Level M) for NPCI UPI URIs.
 */
(function (global) {
  'use strict';

  // GF(256) log/exp tables with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
      EXP[i] = EXP[i - 255];
    }
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function rsGeneratorPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsCompute(data, ecCount) {
    const gen = rsGeneratorPoly(ecCount);
    const buf = new Uint8Array(data.length + ecCount);
    buf.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = buf[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          buf[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return buf.slice(data.length);
  }

  // Version specs for ECC Level M (capacity in bytes, total codewords, blocks: [count, dataPerBlock, ecPerBlock])
  const VERSION_SPECS_M = [
    null,
    { cap: 14, total: 26, blocks: [[1, 16, 10]] }, // v1
    { cap: 26, total: 44, blocks: [[1, 28, 16]] }, // v2
    { cap: 42, total: 70, blocks: [[1, 44, 26]] }, // v3
    { cap: 62, total: 100, blocks: [[2, 32, 18]] }, // v4
    { cap: 84, total: 134, blocks: [[2, 43, 24]] }, // v5
    { cap: 106, total: 172, blocks: [[4, 27, 16]] }, // v6
    { cap: 122, total: 196, blocks: [[4, 31, 18]] }, // v7
    { cap: 152, total: 242, blocks: [[2, 38, 22], [2, 39, 22]] }, // v8
    { cap: 180, total: 292, blocks: [[3, 36, 22], [2, 37, 22]] }, // v9
    { cap: 213, total: 346, blocks: [[4, 43, 26], [1, 44, 26]] }, // v10
  ];

  const ALIGN_POS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
  ];

  // Format strings for ECC M (00) with mask 0..7, pre-computed BCH + XOR 0x5412
  const FORMAT_INFO_M = [
    0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0
  ];
  // Wait: verify standard QR format info for ECC M (00):
  // Mask 0 (000): data=00000 -> BCH(15,5)=0000000000 -> XOR 101010000010010 (0x5412) = 0x5412. Correct!
  // Let's compute BCH dynamically to be 100% certain for all 8 masks!
  function getFormatBits(maskId) {
    const data = (0 << 3) | maskId; // ECC M = 00
    let d = data << 10;
    const gen = 0x537;
    for (let i = 4; i >= 0; i--) {
      if ((d >> (i + 10)) & 1) {
        d ^= gen << i;
      }
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function getVersionBits(version) {
    if (version < 7) return 0;
    let d = version << 12;
    const gen = 0x1f25;
    for (let i = 5; i >= 0; i--) {
      if ((d >> (i + 12)) & 1) {
        d ^= gen << i;
      }
    }
    return (version << 12) | d;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return bytes;
  }

  function encodeData(bytes, version) {
    const spec = VERSION_SPECS_M[version];
    const totalDataCodewords = spec.blocks.reduce((acc, b) => acc + b[0] * b[1], 0);
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    // Byte mode indicator = 0100
    pushBits(0b0100, 4);
    const charCountLen = version <= 9 ? 8 : 16;
    pushBits(bytes.length, charCountLen);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = totalDataCodewords * 8;
    const terminatorLen = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < terminatorLen; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCodewords = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      dataCodewords.push(byte);
    }
    const padBytes = [0xec, 0x11];
    let padIdx = 0;
    while (dataCodewords.length < totalDataCodewords) {
      dataCodewords.push(padBytes[padIdx % 2]);
      padIdx++;
    }

    // Split into blocks & compute RS ECC
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const [count, dataLen, ecLen] of spec.blocks) {
      for (let c = 0; c < count; c++) {
        const block = dataCodewords.slice(offset, offset + dataLen);
        offset += dataLen;
        dataBlocks.push(block);
        ecBlocks.push(Array.from(rsCompute(block, ecLen)));
      }
    }

    const interleaved = [];
    const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
    for (let i = 0; i < maxDataLen; i++) {
      for (const b of dataBlocks) {
        if (i < b.length) interleaved.push(b[i]);
      }
    }
    const maxEcLen = Math.max(...ecBlocks.map((b) => b.length));
    for (let i = 0; i < maxEcLen; i++) {
      for (const b of ecBlocks) {
        if (i < b.length) interleaved.push(b[i]);
      }
    }
    return interleaved;
  }

  function createMatrix(version) {
    const size = version * 4 + 17;
    const mat = Array.from({ length: size }, () => new Int8Array(size)); // 0=empty, 1=white, 2=black
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, dark) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      mat[r][c] = dark ? 2 : 1;
      isFunc[r][c] = 1;
    };

    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setFunc(rr, cc, inOuter && (onBorder || inCore));
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    const pos = ALIGN_POS[version];
    for (const r of pos) {
      for (const c of pos) {
        if (isFunc[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) === 2 || (dr === 0 && dc === 0);
            setFunc(r + dr, c + dc, dark);
          }
        }
      }
    }

    // Dark module
    setFunc(size - 8, 8, true);

    // Reserve format areas
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) isFunc[8][i] = 1;
      if (!isFunc[i][8]) isFunc[i][8] = 1;
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunc[8][size - 1 - i]) isFunc[8][size - 1 - i] = 1;
      if (!isFunc[size - 1 - i][8]) isFunc[size - 1 - i][8] = 1;
    }

    // Version info if >= 7
    if (version >= 7) {
      const vBits = getVersionBits(version);
      for (let i = 0; i < 18; i++) {
        const dark = ((vBits >> i) & 1) === 1;
        const a = Math.floor(i / 3);
        const b = i % 3;
        setFunc(a, size - 11 + b, dark);
        setFunc(size - 11 + b, a, dark);
      }
    }

    return { size, mat, isFunc };
  }

  function placeData(matObj, codewords) {
    const { size, mat, isFunc } = matObj;
    const bits = [];
    for (const cw of codewords) {
      for (let i = 7; i >= 0; i--) bits.push((cw >> i) & 1);
    }

    let bitIdx = 0;
    let up = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const row = up ? size - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!isFunc[row][c]) {
            const bit = bitIdx < bits.length ? bits[bitIdx++] : 0;
            mat[row][c] = bit ? 2 : 1;
          }
        }
      }
      up = !up;
    }
  }

  function applyMaskAndFormat(matObj, maskId) {
    const { size, mat, isFunc } = matObj;
    const masked = mat.map((row) => Int8Array.from(row));
    const maskFn = [
      (r, c) => (r + c) % 2 === 0,
      (r, c) => r % 2 === 0,
      (r, c) => c % 3 === 0,
      (r, c) => (r + c) % 3 === 0,
      (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
      (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
      (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
      (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
    ][maskId];

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskFn(r, c)) {
          masked[r][c] = masked[r][c] === 2 ? 1 : 2;
        }
      }
    }

    const fBits = getFormatBits(maskId);
    for (let i = 0; i < 15; i++) {
      const dark = ((fBits >> i) & 1) === 1;
      const val = dark ? 2 : 1;
      if (i < 6) masked[i][8] = val;
      else if (i < 8) masked[i + 1][8] = val;
      else masked[size - 15 + i][8] = val;

      if (i < 8) masked[8][size - 1 - i] = val;
      else if (i < 9) masked[8][15 - i] = val;
      else masked[8][14 - i] = val;
    }
    return masked;
  }

  function penaltyScore(m) {
    const n = m.length;
    let score = 0;
    // Rule 1: consecutive modules
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (m[r][c] === m[r][c - 1]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (m[r][c] === m[r - 1][c]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = m[r][c];
        if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
      }
    }
    return score;
  }

  function generate(text) {
    const bytes = utf8Bytes(String(text));
    let version = -1;
    for (let v = 1; v < VERSION_SPECS_M.length; v++) {
      if (bytes.length <= VERSION_SPECS_M[v].cap) {
        version = v;
        break;
      }
    }
    if (version === -1) {
      throw new Error('QR payload too long (' + bytes.length + ' bytes)');
    }
    const codewords = encodeData(bytes, version);
    const matObj = createMatrix(version);
    placeData(matObj, codewords);

    let bestMask = 0;
    let bestMat = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const candidate = applyMaskAndFormat(matObj, m);
      const s = penaltyScore(candidate);
      if (s < bestScore) {
        bestScore = s;
        bestMat = candidate;
        bestMask = m;
      }
    }
    return { size: matObj.size, matrix: bestMat, mask: bestMask, version };
  }

  function renderToCanvas(canvas, text, pxSize = 240) {
    const qr = generate(text);
    const quiet = 4;
    const totalMods = qr.size + quiet * 2;
    const scale = Math.max(2, Math.floor(pxSize / totalMods));
    const actualSize = totalMods * scale;
    canvas.width = actualSize;
    canvas.height = actualSize;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, actualSize, actualSize);
    ctx.fillStyle = '#0F172A';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.matrix[r][c] === 2) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return actualSize;
  }

  global.KiranaQR = { generate, renderToCanvas };
})(typeof window !== 'undefined' ? window : globalThis);
