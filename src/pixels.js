// The palette and the low-level pixel drawing shared by the sprite builders
// (sprites.js, bastar.js). No other game code.

// The one 16-colour palette, shared by every theme, the skater and the UI.
export const PALETTE = [
  '#0d0b1a', // 0 ink
  '#1e1e3f', // 1 navy
  '#33306b', // 2 indigo
  '#5d3a8a', // 3 purple
  '#a8417f', // 4 magenta
  '#e0566b', // 5 rose
  '#f58b4c', // 6 orange
  '#ffc857', // 7 gold
  '#fff1d0', // 8 cream
  '#ffffff', // 9 white
  '#2a9d8f', // 10 teal
  '#7fd6b5', // 11 mint
  '#4b5675', // 12 slate
  '#8a95b5', // 13 steel
  '#6e4434', // 14 brown
  '#d08b5b', // 15 skin
];

export const COL = {
  ink: PALETTE[0],
  navy: PALETTE[1],
  indigo: PALETTE[2],
  purple: PALETTE[3],
  magenta: PALETTE[4],
  rose: PALETTE[5],
  orange: PALETTE[6],
  gold: PALETTE[7],
  cream: PALETTE[8],
  white: PALETTE[9],
  teal: PALETTE[10],
  mint: PALETTE[11],
  slate: PALETTE[12],
  steel: PALETTE[13],
  brown: PALETTE[14],
  skin: PALETTE[15],
};

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// A rect's colour is a palette colour, or a role name ('shirt', 'deck'...)
// looked up in `look`, which can give a colour or a two-colour pattern.
export function fillRects(g, rects, look) {
  for (const [col, x, y, w, h] of rects) {
    const c = look && col in look ? look[col] : col;
    if (typeof c === 'string') {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    } else {
      fillPattern(g, c, x, y, w, h);
    }
  }
}

// Two-colour pattern ({ a, b, kind: 'rows' | 'cols' | 'check' }), fixed to the
// sprite's pixel grid so neighbouring rects line up.
export function fillPattern(g, p, x, y, w, h) {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const odd = p.kind === 'rows' ? yy & 1 : p.kind === 'cols' ? xx & 1 : (xx + yy) & 1;
      g.fillStyle = odd ? p.b : p.a;
      g.fillRect(xx, yy, 1, 1);
    }
  }
}

// 1 px outline around everything drawn so far.
export function addOutline(g, w, h, color) {
  const d = g.getImageData(0, 0, w, h).data;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  g.fillStyle = color;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) {
        g.fillRect(x, y, 1, 1);
      }
    }
  }
}

// Pixel rows to a canvas: each char maps to a colour, '.' is transparent.
export function fromRows(rows, colours) {
  const c = makeCanvas(rows[0].length, rows.length);
  const g = c.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const col = colours[row[x]];
      if (col) {
        g.fillStyle = col;
        g.fillRect(x, y, 1, 1);
      }
    }
  });
  return c;
}
