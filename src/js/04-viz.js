/* ============================================================
   مهسا · QR encoder, SVG charts, print/PDF builder, exporters
   ============================================================ */

/* ------------------------------------------------------------------
   1. QR code encoder (byte mode, versions 1–10, ECC level L)
   ------------------------------------------------------------------ */
M.QR = (function () {
  const EC_CODEWORDS = { 1: 7, 2: 10, 3: 15, 4: 20, 5: 26, 6: 18, 7: 20, 8: 24, 9: 30, 10: 18 };
  const EC_BLOCKS = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2, 7: 2, 8: 2, 9: 2, 10: 4 };
  const TOTAL_CODEWORDS = { 1: 26, 2: 44, 3: 70, 4: 100, 5: 134, 6: 172, 7: 196, 8: 242, 9: 292, 10: 346 };
  const ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30],
    6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
  };

  /* GF(256) tables */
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
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const res = new Array(ecCount).fill(0);
    for (const byte of data) {
      const factor = byte ^ res[0];
      res.shift();
      res.push(0);
      for (let i = 0; i < ecCount; i++) res[i] ^= gfMul(gen[i + 1], factor);
    }
    return res;
  }

  function dataCodewords(version) {
    return TOTAL_CODEWORDS[version] - EC_CODEWORDS[version] * EC_BLOCKS[version];
  }

  function pickVersion(byteLength) {
    for (let v = 1; v <= 10; v++) {
      const capacity = dataCodewords(v) - (v >= 10 ? 3 : 2);
      if (byteLength <= capacity) return v;
    }
    return null;
  }

  function buildCodewords(bytes, version) {
    const totalData = dataCodewords(version);
    const bits = [];
    const push = (value, length) => {
      for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1);
    };
    push(0b0100, 4); // byte mode
    push(bytes.length, version >= 10 ? 16 : 8);
    bytes.forEach((b) => push(b, 8));
    const capacityBits = totalData * 8;
    for (let i = 0; i < 4 && bits.length < capacityBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      data.push(byte);
    }
    const pads = [0xec, 0x11];
    let p = 0;
    while (data.length < totalData) data.push(pads[p++ % 2]);
    return data;
  }

  function addEc(data, version) {
    const ecCount = EC_CODEWORDS[version];
    const blocks = EC_BLOCKS[version];
    const total = TOTAL_CODEWORDS[version];
    const blockLen = Math.floor(total / blocks);
    const blocksList = [];
    let offset = 0;
    for (let i = 0; i < blocks; i++) {
      const len = blockLen - ecCount + (i === blocks - 1 ? total - blockLen * blocks : 0);
      const chunk = data.slice(offset, offset + len);
      offset += len;
      blocksList.push({ data: chunk, ec: rsEncode(chunk, ecCount) });
    }
    const out = [];
    const maxData = Math.max(...blocksList.map((b) => b.data.length));
    for (let i = 0; i < maxData; i++) {
      blocksList.forEach((b) => {
        if (i < b.data.length) out.push(b.data[i]);
      });
    }
    for (let i = 0; i < ecCount; i++) blocksList.forEach((b) => out.push(b.ec[i]));
    return out;
  }

  class Matrix {
    constructor(size) {
      this.size = size;
      this.modules = Array.from({ length: size }, () => new Array(size).fill(null));
      this.reserved = Array.from({ length: size }, () => new Array(size).fill(false));
    }
    set(row, col, value) {
      this.modules[row][col] = value ? 1 : 0;
      this.reserved[row][col] = true;
    }
    get(row, col) {
      if (row < 0 || col < 0 || row >= this.size || col >= this.size) return 0;
      return this.modules[row][col] || 0;
    }
  }

  function placeholder(row, col, size) {
    return (
      (row < 9 && col < 9) ||
      (row < 9 && col >= size - 8) ||
      (row >= size - 8 && col < 9)
    );
  }

  function drawFunctionPatterns(m, version) {
    const size = m.size;
    // timing
    for (let i = 0; i < size; i++) {
      if (!m.reserved[6][i]) m.set(6, i, i % 2 === 0);
      if (!m.reserved[i][6]) m.set(i, 6, i % 2 === 0);
    }
    // finders
    const finder = (row, col) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = row + r, cc = col + c;
          if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
          const inRing = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6));
          const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          m.set(rr, cc, inRing || inCore ? 1 : 0);
        }
      }
    };
    finder(0, 0);
    finder(0, size - 7);
    finder(size - 7, 0);

    // alignment
    const centers = ALIGN[version] || [];
    centers.forEach((r) => {
      centers.forEach((c) => {
        if (placeholder(r, c, size)) return;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const edge = Math.max(Math.abs(dr), Math.abs(dc));
            m.set(r + dr, c + dc, edge === 1 ? 0 : 1);
          }
        }
      });
    });

    // reserve format areas
    for (let i = 0; i < 9; i++) {
      if (!m.reserved[8][i]) m.reserved[8][i] = true;
      if (!m.reserved[i][8]) m.reserved[i][8] = true;
    }
    for (let i = 0; i < 8; i++) {
      m.reserved[8][size - 1 - i] = true;
      m.reserved[size - 1 - i][8] = true;
    }
    // dark module
    m.set(size - 8, 8, 1);
    // version info
    if (version >= 7) {
      for (let i = 0; i < 6; i++) {
        for (let j = 0; j < 3; j++) {
          m.reserved[i][size - 11 + j] = true;
          m.reserved[size - 11 + j][i] = true;
        }
      }
    }
  }

  function formatBits(mask) {
    const data = (0b01 << 3) | mask; // ECC level L
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }

  function versionBits(version) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
    return (version << 12) | rem;
  }

  function drawFormat(m, mask, version) {
    const size = m.size;
    const bits = formatBits(mask);
    for (let i = 0; i < 15; i++) {
      const bit = (bits >> i) & 1;
      // vertical strip near top-left
      if (i < 6) m.set(i, 8, bit);
      else if (i < 8) m.set(i + 1, 8, bit);
      else m.set(size - 15 + i, 8, bit);
      // horizontal strip
      if (i < 8) m.set(8, size - 1 - i, bit);
      else if (i < 9) m.set(8, 15 - i - 1 + 1, bit);
      else m.set(8, 15 - i - 1, bit);
    }
    m.set(size - 8, 8, 1);
    if (version >= 7) {
      const vb = versionBits(version);
      for (let i = 0; i < 18; i++) {
        const bit = (vb >> i) & 1;
        m.set(Math.floor(i / 3), size - 11 + (i % 3), bit);
        m.set(size - 11 + (i % 3), Math.floor(i / 3), bit);
      }
    }
  }

  function placeData(m, codewords) {
    const size = m.size;
    let bitIndex = 0;
    const totalBits = codewords.length * 8;
    const bitAt = (idx) => {
      if (idx >= totalBits) return 0;
      const byte = codewords[idx >> 3];
      return (byte >> (7 - (idx & 7))) & 1;
    };
    let upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--; // skip vertical timing
      for (let i = 0; i < size; i++) {
        const row = upward ? size - 1 - i : i;
        for (let c = 0; c < 2; c++) {
          const cc = col - c;
          if (m.reserved[row][cc]) continue;
          m.modules[row][cc] = bitAt(bitIndex++);
        }
      }
      upward = !upward;
    }
  }

  const MASKS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (r, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  function applyMask(m, maskIndex) {
    const fn = MASKS[maskIndex];
    const out = m.modules.map((row) => row.slice());
    for (let r = 0; r < m.size; r++) {
      for (let c = 0; c < m.size; c++) {
        if (!m.reserved[r][c] && fn(r, c)) out[r][c] ^= 1;
      }
    }
    return out;
  }

  function penalty(grid) {
    const size = grid.length;
    let score = 0;
    // rule 1: runs
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (grid[r][c] === grid[r][c - 1]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (grid[r][c] === grid[r - 1][c]) run++;
        else { if (run >= 5) score += 3 + (run - 5); run = 1; }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    // rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
      }
    }
    // rule 3: finder-like patterns 1:1:3:1:1
    const pattern = [1, 0, 1, 1, 1, 0, 1];
    const checkLine = (line) => {
      for (let i = 0; i + 7 <= line.length; i++) {
        let ok = true;
        for (let j = 0; j < 7; j++) if (line[i + j] !== pattern[j]) { ok = false; break; }
        if (ok) score += 40;
      }
    };
    for (let r = 0; r < size; r++) checkLine(grid[r]);
    for (let c = 0; c < size; c++) checkLine(grid.map((row) => row[c]));
    // rule 4: dark ratio
    let dark = 0;
    grid.forEach((row) => row.forEach((v) => (dark += v ? 1 : 0)));
    const ratio = (dark / (size * size)) * 100;
    score += Math.floor(Math.abs(ratio - 50) / 5) * 10;
    return score;
  }

  function encode(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text)));
    const version = pickVersion(bytes.length);
    if (!version) throw new Error('متن برای QR بسیار طولانی است.');
    const size = version * 4 + 17;
    const data = buildCodewords(bytes, version);
    const codewords = addEc(data, version);

    const m = new Matrix(size);
    drawFunctionPatterns(m, version);
    placeData(m, codewords);

    let best = null;
    for (let mask = 0; mask < 8; mask++) {
      const grid = applyMask(m, mask);
      // draw format info into a copy for scoring
      const scoring = new Matrix(size);
      scoring.modules = grid.map((r) => r.slice());
      scoring.reserved = m.reserved.map((r) => r.slice());
      drawFormat(scoring, mask, version);
      const score = penalty(scoring.modules);
      if (!best || score < best.score) best = { score, mask, grid: scoring.modules };
    }
    return { size, version, modules: best.grid, mask: best.mask };
  }

  /** render into a canvas element */
  function toCanvas(text, canvas, options = {}) {
    const { margin = 4, dark = '#0F172A', light = '#FFFFFF', scale = 6 } = options;
    const { size, modules } = encode(text);
    const dim = (size + margin * 2) * scale;
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = dark;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
      }
    }
    return canvas;
  }

  function toSvg(text, options = {}) {
    const { margin = 4, dark = '#0F172A', light = '#FFFFFF' } = options;
    const { size, modules } = encode(text);
    let path = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) path += `M${c + margin} ${r + margin}h1v1h-1z`;
      }
    }
    const dim = size + margin * 2;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges" width="100%" height="100%"><rect width="${dim}" height="${dim}" fill="${light}"/><path d="${path}" fill="${dark}"/></svg>`;
  }

  return { encode, toCanvas, toSvg };
})();

/* ------------------------------------------------------------------
   2. SVG charts
   ------------------------------------------------------------------ */
M.Chart = (function () {
  const NICE_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];
  const niceMax = (value) => {
    if (value <= 0) return 10;
    const exp = Math.pow(10, Math.floor(Math.log10(value)));
    const frac = value / exp;
    const nice = NICE_STEPS.find((s) => s >= frac * 1.0001) || 10;
    return nice * exp;
  };

  function emptyState(msg) {
    return `<div class="empty" style="padding:26px"><p style="margin:0">${M.esc(msg || 'داده‌ای برای نمایش نیست.')}</p></div>`;
  }

  /** line / area chart */
  function line({ labels = [], series = [], height = 220, format = (v) => M.fmtMoney(v, { short: true }), showGrid = true, area = true }) {
    if (!labels.length || !series.length) return emptyState();
    const W = 640, H = height, padR = 54, padL = 8, padT = 14, padB = 26;
    const innerW = W - padR - padL;
    const innerH = H - padT - padB;
    const allValues = series.flatMap((s) => s.values);
    const max = niceMax(Math.max(1, ...allValues));
    const x = (i) => padL + (labels.length === 1 ? innerW / 2 : (i / (labels.length - 1)) * innerW);
    const y = (v) => padT + innerH - (v / max) * innerH;

    let grid = '';
    if (showGrid) {
      for (let i = 0; i <= 4; i++) {
        const gy = padT + (innerH / 4) * i;
        const val = max - (max / 4) * i;
        grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="var(--line)" stroke-width="1" stroke-dasharray="${i === 4 ? '0' : '3 4'}"/>`;
        grid += `<text x="${W - padR + 8}" y="${gy + 4}" font-size="9.5" fill="var(--muted-2)" font-family="inherit">${format(val)}</text>`;
      }
    }

    let paths = '';
    let dots = '';
    let gradients = '';
    series.forEach((s, si) => {
      const color = s.color || ['var(--blue)', 'var(--green)', 'var(--amber)', 'var(--violet)'][si % 4];
      const pts = s.values.map((v, i) => [x(i), y(v)]);
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
      if (area) {
        const gid = `grad${si}_${Math.random().toString(36).slice(2, 7)}`;
        gradients += `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity="0.24"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient>`;
        paths += `<path d="${d} L${pts[pts.length - 1][0]} ${padT + innerH} L${pts[0][0]} ${padT + innerH} Z" fill="url(#${gid})"/>`;
      }
      paths += `<path d="${d}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
      pts.forEach((p, i) => {
        dots += `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 3.6 : 2.6}" fill="var(--paper)" stroke="${color}" stroke-width="2"/>`;
      });
    });

    let xLabels = '';
    labels.forEach((lab, i) => {
      xLabels += `<text x="${x(i)}" y="${H - 8}" font-size="9.5" fill="var(--muted-2)" text-anchor="middle" font-family="inherit">${M.esc(lab)}</text>`;
    });

    const hit = labels
      .map((_, i) => `<rect x="${x(i) - innerW / labels.length / 2}" y="${padT}" width="${innerW / labels.length}" height="${innerH}" fill="transparent" data-i="${i}" class="chart-hit"/>`)
      .join('');

    return `<div class="chart-box" data-chart="line" data-labels="${M.esc(JSON.stringify(labels))}" data-series="${M.esc(
      JSON.stringify(series.map((s) => ({ name: s.name, color: s.color, values: s.values })))
    )}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">${gradients}${grid}${paths}${dots}${xLabels}${hit}</svg></div>`;
  }

  /** grouped / stacked bar chart */
  function bars({ labels = [], series = [], height = 220, stacked = false, format = (v) => M.fmtMoney(v, { short: true }) }) {
    if (!labels.length || !series.length) return emptyState();
    const W = 640, H = height, padR = 54, padL = 8, padT = 14, padB = 26;
    const innerW = W - padR - padL;
    const innerH = H - padT - padB;
    const totals = labels.map((_, i) =>
      stacked ? M.sum(series, (s) => Number(s.values[i]) || 0) : Math.max(...series.map((s) => Number(s.values[i]) || 0))
    );
    const max = niceMax(Math.max(1, ...totals));
    const groupW = innerW / labels.length;
    const barW = stacked ? Math.min(34, groupW * 0.5) : Math.min(20, (groupW * 0.62) / series.length);

    let grid = '';
    for (let i = 0; i <= 4; i++) {
      const gy = padT + (innerH / 4) * i;
      const val = max - (max / 4) * i;
      grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="var(--line)" stroke-dasharray="${i === 4 ? '0' : '3 4'}"/>`;
      grid += `<text x="${W - padR + 8}" y="${gy + 4}" font-size="9.5" fill="var(--muted-2)" font-family="inherit">${format(val)}</text>`;
    }

    let bars = '';
    labels.forEach((lab, i) => {
      const gx = padL + groupW * i + groupW / 2;
      if (stacked) {
        let acc = 0;
        series.forEach((s, si) => {
          const v = Number(s.values[i]) || 0;
          const h = (v / max) * innerH;
          const yy = padT + innerH - acc - h;
          const color = s.color || ['var(--blue)', 'var(--green)', 'var(--amber)'][si % 3];
          if (h > 0.5)
            bars += `<rect x="${gx - barW / 2}" y="${yy}" width="${barW}" height="${h}" fill="${color}" rx="2"><title>${M.esc(
              `${s.name}: ${format(v)}`
            )}</title></rect>`;
          acc += h;
        });
      } else {
        series.forEach((s, si) => {
          const v = Number(s.values[i]) || 0;
          const h = (v / max) * innerH;
          const color = s.color || ['var(--blue)', 'var(--green)', 'var(--amber)', 'var(--violet)'][si % 4];
          const bx = gx - (series.length * barW + (series.length - 1) * 3) / 2 + si * (barW + 3);
          if (h > 0.5)
            bars += `<rect x="${bx}" y="${padT + innerH - h}" width="${barW}" height="${h}" fill="${color}" rx="2" opacity="0.92"><title>${M.esc(
              `${s.name}: ${format(v)}`
            )}</title></rect>`;
        });
      }
      bars += `<text x="${gx}" y="${H - 8}" font-size="9.5" fill="var(--muted-2)" text-anchor="middle" font-family="inherit">${M.esc(lab)}</text>`;
    });

    return `<div class="chart-box"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px">${grid}${bars}</svg></div>`;
  }

  /** donut chart */
  function donut({ data = [], size = 168, thickness = 18, centerLabel = '', centerValue = '' }) {
    const total = M.sum(data, (d) => d.value);
    if (!total) return emptyState();
    const r = (size - thickness) / 2;
    const c = size / 2;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    let segs = '';
    data.forEach((d) => {
      const frac = d.value / total;
      const len = frac * circ;
      segs += `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${d.color || 'var(--blue)'}" stroke-width="${thickness}" stroke-dasharray="${len} ${circ - len}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${c} ${c})" stroke-linecap="butt"/>`;
      offset += len;
    });
    return `<div class="chart-box" style="width:${size}px;max-width:100%;margin:auto">
      <svg viewBox="0 0 ${size} ${size}" style="width:100%;height:auto">
        <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="var(--paper-tint)" stroke-width="${thickness}"/>
        ${segs}
      </svg>
      <div class="donut-center"><div><div class="dc-val">${centerValue}</div><div class="dc-lab">${M.esc(centerLabel)}</div></div></div>
    </div>`;
  }

  function spark(values = [], color = 'var(--blue)', w = 120, h = 34) {
    if (!values.length) return '';
    const max = Math.max(...values, 1);
    const min = Math.min(...values, 0);
    const span = max - min || 1;
    const pts = values.map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * w;
      const y = h - ((v - min) / span) * (h - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px"><polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.9"/></svg>`;
  }

  /** tooltip behaviour for line charts (attach once after render) */
  function attach(scope = document) {
    M.$$('[data-chart="line"]', scope).forEach((box) => {
      if (box.dataset.bound) return;
      box.dataset.bound = '1';
      let labels = [];
      let series = [];
      try {
        labels = JSON.parse(box.dataset.labels || '[]');
        series = JSON.parse(box.dataset.series || '[]');
      } catch (e) { return; }
      const tip = M.el('div', { class: 'chart-tip', style: { display: 'none' } });
      box.appendChild(tip);
      box.addEventListener('mousemove', (ev) => {
        const hit = ev.target.closest('.chart-hit');
        if (!hit) { tip.style.display = 'none'; return; }
        const i = Number(hit.dataset.i);
        const rect = box.getBoundingClientRect();
        tip.innerHTML = `<b>${M.esc(labels[i] || '')}</b><br>${series
          .map((s) => `<span style="opacity:.8">${M.esc(s.name)}:</span> ${M.fmtToman(s.values[i] || 0)}`)
          .join('<br>')}`;
        tip.style.display = 'block';
        tip.style.left = `${ev.clientX - rect.left}px`;
        tip.style.top = `${Math.max(28, ev.clientY - rect.top)}px`;
      });
      box.addEventListener('mouseleave', () => (tip.style.display = 'none'));
    });
  }

  function legend(items) {
    return `<div class="chart-legend">${items
      .map((i) => `<span class="cl"><i style="background:${i.color}"></i>${M.esc(i.label)}</span>`)
      .join('')}</div>`;
  }

  function hbars(items, format = (v) => M.fmtToman(v)) {
    if (!items.length) return emptyState();
    const max = Math.max(...items.map((i) => i.amount || i.value || 0), 1);
    return `<div class="hbar-list">${items
      .map((i) => {
        const v = i.amount || i.value || 0;
        return `<div class="hbar">
          <div class="hb-top"><span class="hb-name">${i.icon ? M.icon(i.icon, 14).__raw : ''}${M.esc(i.label)}</span><span class="hb-val">${format(v)}</span></div>
          <div class="hb-track"><div class="hb-fill" style="width:${(v / max) * 100}%;background:${i.color || 'var(--blue)'}"></div></div>
        </div>`;
      })
      .join('')}</div>`;
  }

  return { line, bars, donut, spark, attach, legend, hbars, niceMax, emptyState };
})();

/* ------------------------------------------------------------------
   3. print / PDF documents
   ------------------------------------------------------------------ */
M.Print = (function () {
  const root = () => document.getElementById('printRoot');

  function header({ title, subtitle = '', building = null, meta = [] }) {
    return `<div class="print-doc-head">
      <div>
        <h2>${M.esc(title)}</h2>
        ${subtitle ? `<div style="font-size:12px;color:#5B6B85;margin-top:4px">${M.esc(subtitle)}</div>` : ''}
      </div>
      <div class="pmeta">
        <div><b>${M.esc((building && building.name) || M.Store.state.settings.platformName)}</b></div>
        ${building && building.address ? `<div>${M.esc(building.address)}</div>` : ''}
        ${meta.map((m) => `<div>${M.esc(m)}</div>`).join('')}
        <div>تاریخ چاپ: ${M.jDate(new Date())}</div>
      </div>
    </div>`;
  }

  function show({ title = 'سند', html = '', landscape = false, autoPrint = false }) {
    const r = root();
    if (!r) return;
    r.innerHTML = `
      <div class="print-toolbar">
        <span class="pt-title">${M.esc(title)}</span>
        <button class="btn btn-sm btn-primary" id="printNowBtn">${M.icon('print', 15).__raw} چاپ / ذخیره PDF</button>
        <button class="btn btn-sm btn-ghost" style="color:#fff" id="printCloseBtn">${M.icon('x', 15).__raw} بستن</button>
      </div>
      <div class="print-page" ${landscape ? 'style="max-width:1160px"' : ''}>${html}
        <div class="p-foot"><span>مهسا — سامانه مدیریت هوشمند ساختمان</span><span>mahsa.app</span></div>
      </div>`;
    r.classList.add('active');
    r.querySelector('#printCloseBtn').onclick = () => r.classList.remove('active');
    r.querySelector('#printNowBtn').onclick = () => window.print();
    if (autoPrint) setTimeout(() => window.print(), 260);
  }

  function invoiceDoc(inv, { building, unit }) {
    const rows = inv.items
      .map((it, i) => `<tr><td>${M.fmtNum(i + 1)}</td><td>${M.esc(it.title)}</td><td>${M.esc(
        { equal: 'مساوی', area: 'بر اساس متراژ', coefficient: 'بر اساس ضریب', fixed: 'ثابت هر واحد' }[it.method] || '—'
      )}</td><td>${M.fmtMoney(it.amount)}</td></tr>`)
      .join('');
    return `${header({
      title: `صورتحساب شارژ — ${M.periodLabel(inv.period)}`,
      subtitle: `شماره فاکتور: ${inv.number}`,
      building,
      meta: [`واحد: ${unit.number}`, `طبقه: ${M.fmtNum(unit.floor || 0)}`],
    })}
    <table>
      <thead><tr><th style="width:34px">#</th><th>شرح</th><th style="width:120px">روش تقسیم</th><th style="width:110px">مبلغ (تومان)</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals-row"><span>جمع اقلام</span><span>${M.fmtMoney(M.sum(inv.items, (i) => i.amount))} تومان</span></div>
    ${inv.penalty ? `<div class="totals-row" style="border:0;font-weight:600;font-size:11.5px;color:#A81B1B"><span>جریمه تأخیر</span><span>${M.fmtMoney(inv.penalty)} تومان</span></div>` : ''}
    ${inv.discount ? `<div class="totals-row" style="border:0;font-weight:600;font-size:11.5px;color:#0B7A3B"><span>تخفیف</span><span>${M.fmtMoney(inv.discount)} تومان</span></div>` : ''}
    <div class="totals-row"><span>مبلغ نهایی</span><span>${M.fmtMoney(inv.total)} تومان</span></div>
    <div class="totals-row" style="border:0;font-size:11.5px;font-weight:600"><span>پرداخت‌شده</span><span>${M.fmtMoney(inv.paidAmount)} تومان</span></div>
    <div class="totals-row"><span>مانده</span><span>${M.fmtMoney(Math.max(0, inv.total - inv.paidAmount))} تومان</span></div>
    <p style="margin-top:16px;font-size:11px;color:#5B6B85">مهلت پرداخت: ${M.jDate(inv.dueDate)} — تاریخ صدور: ${M.jDate(inv.issueDate)}</p>
    <div class="print-sign"><div>مهر و امضای مدیر ساختمان</div><div>امضای ساکن</div></div>`;
  }

  function statementDoc({ building, unit, statement, period }) {
    const rows = statement.invoices
      .map(
        (i) =>
          `<tr><td>${M.periodLabel(i.period)}</td><td>${i.number}</td><td>${M.jDate(i.issueDate)}</td><td>${M.fmtMoney(i.total)}</td><td>${M.fmtMoney(
            i.paidAmount
          )}</td><td>${M.fmtMoney(Math.max(0, i.total - i.paidAmount))}</td></tr>`
      )
      .join('');
    return `${header({
      title: 'صورت‌حساب واحد',
      subtitle: `واحد ${unit.number} — ${unit.ownerName || unit.tenantName || ''}`,
      building,
      meta: [`متراژ: ${M.fmtNum(unit.area)} متر`, `شارژ واحد: ${M.fmtNum(unit.coefficient)}٪`],
    })}
    <table><thead><tr><th>دوره</th><th>شماره فاکتور</th><th>تاریخ</th><th>مبلغ</th><th>پرداخت</th><th>مانده</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="totals-row"><span>جمع بدهی</span><span>${M.fmtMoney(statement.totalDebit)} تومان</span></div>
    <div class="totals-row" style="border:0;font-size:11.5px;font-weight:600"><span>جمع پرداخت</span><span>${M.fmtMoney(statement.totalCredit)} تومان</span></div>
    <div class="totals-row"><span>مانده حساب</span><span>${M.fmtMoney(statement.balance)} تومان</span></div>
    <div class="print-sign"><div>مدیر ساختمان</div><div>مالک / ساکن</div></div>`;
  }

  function reportDoc({ building, title, subtitle, sections = [] }) {
    const body = sections
      .map((s) => {
        if (s.type === 'table') {
          return `<h3>${M.esc(s.title)}</h3><table><thead><tr>${s.columns.map((c) => `<th>${M.esc(c)}</th>`).join('')}</tr></thead><tbody>${s.rows
            .map((r) => `<tr>${r.map((c) => `<td>${M.esc(c)}</td>`).join('')}</tr>`)
            .join('')}</tbody></table>`;
        }
        if (s.type === 'totals') {
          return `<div class="totals-row"><span>${M.esc(s.title)}</span><span>${M.esc(s.value)}</span></div>`;
        }
        if (s.type === 'text') return `<h3>${M.esc(s.title)}</h3><p style="font-size:12px;line-height:2">${M.esc(s.text)}</p>`;
        return '';
      })
      .join('');
    return `${header({ title, subtitle, building })}${body}
      <div class="print-sign"><div>تهیه‌کننده</div><div>مدیر ساختمان</div><div>بازرس</div></div>`;
  }

  return { show, invoiceDoc, statementDoc, reportDoc, header };
})();

/* ------------------------------------------------------------------
   4. exporters (CSV / JSON / clipboard)
   ------------------------------------------------------------------ */
M.Export = {
  csvCell(v) {
    const s = String(v ?? '');
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  },

  csv(filename, headers, rows) {
    const lines = [headers.map((h) => this.csvCell(h)).join(',')];
    rows.forEach((r) => lines.push(r.map((c) => this.csvCell(c)).join(',')));
    const content = '\ufeff' + lines.join('\r\n');
    M.download(filename, content, 'text/csv;charset=utf-8');
    M.toast('فایل CSV آماده دانلود شد.', 'success');
  },

  unitsCsv(buildingId) {
    const units = M.S.units(buildingId);
    this.csv(
      `units-${M.periodOf()}.csv`,
      ['شماره واحد', 'طبقه', 'متراژ', 'شارژ (درصد)', 'وضعیت', 'مالک', 'موبایل مالک', 'مستأجر', 'موبایل مستأجر', 'بدهی (تومان)'],
      units.map((u) => [
        u.number, u.floor, u.area, u.coefficient, M.label('OCCUPANCY', u.occupancy),
        u.ownerName || '', u.ownerPhone || '', u.tenantName || '', u.tenantPhone || '', M.Money.unitDebt(u.id),
      ])
    );
  },

  invoicesCsv(buildingId, period) {
    const rows = M.S.invoices(buildingId, period).map((inv) => {
      const unit = M.S.unit(inv.unitId) || {};
      return [
        inv.number, unit.number || '', M.periodLabel(inv.period), M.jDate(inv.issueDate), M.jDate(inv.dueDate),
        inv.total, inv.paidAmount, Math.max(0, inv.total - inv.paidAmount), M.label('INVOICE_STATUS', inv.status),
      ];
    });
    this.csv(`invoices-${period || M.periodOf()}.csv`,
      ['شماره فاکتور', 'واحد', 'دوره', 'تاریخ صدور', 'مهلت', 'مبلغ کل', 'پرداخت‌شده', 'مانده', 'وضعیت'], rows);
  },

  ledgerCsv(buildingId) {
    const rows = M.Accounting.ledger(buildingId).map((r) => [
      M.jDate(r.date), r.direction === 'in' ? 'درآمد' : 'هزینه', r.title, r.amount, r.method || '', r.ref || '',
    ]);
    this.csv(`ledger-${M.periodOf()}.csv`, ['تاریخ', 'نوع', 'شرح', 'مبلغ (تومان)', 'روش', 'کد پیگیری'], rows);
  },

  backup() {
    const json = M.Store.exportJson();
    M.download(`mahsa-backup-${M.periodOf()}-${Date.now()}.json`, json, 'application/json');
    M.toast('نسخه پشتیبان دانلود شد.', 'success');
  },

  async importFile(file) {
    try {
      const text = await file.text();
      M.Store.importJson(text);
      M.toast('داده‌ها با موفقیت بازیابی شد.', 'success');
      setTimeout(() => location.reload(), 700);
    } catch (e) {
      M.toast('فایل پشتیبان معتبر نیست: ' + e.message, 'error', 6000);
    }
  },
};
