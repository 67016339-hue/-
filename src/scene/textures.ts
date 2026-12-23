import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  options: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    wrap?: boolean;
  } = {},
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = options.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  if (options.wrap !== false) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random helper so every render looks identical and balanced
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface ProceduralTextures {
  footballPitch: THREE.CanvasTexture;
  domeRoof: THREE.CanvasTexture;
  domeRoofBump: THREE.CanvasTexture;
  terracottaTile: THREE.CanvasTexture;
  terracottaTileBump: THREE.CanvasTexture;
  yellowTile: THREE.CanvasTexture;
  slateMetalRoof: THREE.CanvasTexture;
  slateMetalBump: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  groundGrass: THREE.CanvasTexture;
  courtFloor: THREE.CanvasTexture;
  thaiFlag: THREE.CanvasTexture;
  classroomWindowStrip: THREE.CanvasTexture;
  brickWall: THREE.CanvasTexture;
  schoolSign: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy));
  const created: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    created.push(t);
    return t;
  };

  // 1. Football Pitch (regulation-styled mowed grass stripes + crisp white lines)
  const footballPitch = (() => {
    const [c, ctx] = makeCanvas(1024, 1536);
    const rand = seededRandom(101);

    // Rich sunlit base green gradient slightly warmer near edges
    ctx.fillStyle = '#538638';
    ctx.fillRect(0, 0, c.width, c.height);

    // Horizontal mowed turf bands
    const stripeCount = 14;
    const stripeH = c.height / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(116, 166, 68, 0.34)' : 'rgba(54, 102, 34, 0.28)';
      ctx.fillRect(0, i * stripeH, c.width, stripeH);
    }

    // Subtle turf wear and organic variation
    for (let i = 0; i < 6500; i++) {
      const x = rand() * c.width;
      const y = rand() * c.height;
      const w = 3 + rand() * 14;
      const h = 2 + rand() * 8;
      ctx.fillStyle =
        rand() > 0.5 ? 'rgba(138, 178, 86, 0.08)' : 'rgba(42, 76, 26, 0.08)';
      ctx.fillRect(x, y, w, h);
    }

    // Subtle worn patches near goal mouths & center circle (natural lived-in school pitch)
    const drawWear = (cx: number, cy: number, rx: number, ry: number, alpha: number) => {
      const g = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
      g.addColorStop(0, `rgba(148, 140, 92, ${alpha})`);
      g.addColorStop(1, 'rgba(148, 140, 92, 0)');
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawWear(512, 160, 120, 65, 0.22);
    drawWear(512, 1376, 120, 65, 0.22);
    drawWear(512, 768, 110, 95, 0.12);

    // Crisp pitch markings
    const padX = 76;
    const padY = 92;
    const fw = c.width - padX * 2;
    const fh = c.height - padY * 2;

    ctx.strokeStyle = 'rgba(248, 250, 245, 0.92)';
    ctx.lineWidth = 8;

    // Outer boundary
    ctx.strokeRect(padX, padY, fw, fh);

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(padX, c.height / 2);
    ctx.lineTo(c.width - padX, c.height / 2);
    ctx.stroke();

    // Center circle & spot
    ctx.beginPath();
    ctx.arc(c.width / 2, c.height / 2, 118, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(248, 250, 245, 0.95)';
    ctx.beginPath();
    ctx.arc(c.width / 2, c.height / 2, 10, 0, Math.PI * 2);
    ctx.fill();

    // Top and bottom penalty areas & goal areas
    const penW = fw * 0.56;
    const penH = fh * 0.155;
    const goalW = fw * 0.26;
    const goalH = fh * 0.055;

    // North (top)
    ctx.strokeRect((c.width - penW) / 2, padY, penW, penH);
    ctx.strokeRect((c.width - goalW) / 2, padY, goalW, goalH);
    ctx.beginPath();
    ctx.arc(c.width / 2, padY + penH * 0.66, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c.width / 2, padY + penH * 0.66, 98, 0.36, Math.PI - 0.36);
    ctx.stroke();

    // South (bottom)
    ctx.strokeRect((c.width - penW) / 2, c.height - padY - penH, penW, penH);
    ctx.strokeRect((c.width - goalW) / 2, c.height - padY - goalH, goalW, goalH);
    ctx.beginPath();
    ctx.arc(c.width / 2, c.height - padY - penH * 0.66, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(c.width / 2, c.height - padY - penH * 0.66, 98, Math.PI + 0.36, Math.PI * 2 - 0.36);
    ctx.stroke();

    // Corner arcs
    const r = 24;
    ctx.beginPath();
    ctx.arc(padX, padY, r, 0, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c.width - padX, padY, r, Math.PI / 2, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX, c.height - padY, r, -Math.PI / 2, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c.width - padX, c.height - padY, r, Math.PI, Math.PI * 1.5);
    ctx.stroke();

    return track(finalizeTexture(c, aniso, { wrap: false }));
  })();

  // 2. Curved Dome Brick-Orange Standing Seam Metal Sheet + Bump
  const domeRoof = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRandom(202);
    ctx.fillStyle = '#cf6d51';
    ctx.fillRect(0, 0, 512, 512);

    const ribs = 16;
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * step;
      const g = ctx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0, '#a84b34');
      g.addColorStop(0.12, '#df7d61');
      g.addColorStop(0.5, '#cc6a4f');
      g.addColorStop(0.88, '#bf5e44');
      g.addColorStop(1, '#98422d');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, step, 512);
    }

    // Subtle sheet overlap seams horizontally
    for (let y = 0; y < 512; y += 128) {
      ctx.fillStyle = 'rgba(72, 24, 14, 0.14)';
      ctx.fillRect(0, y, 512, 3);
      ctx.fillStyle = 'rgba(255, 200, 180, 0.1)';
      ctx.fillRect(0, y + 3, 512, 2);
    }

    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,215,195,0.04)' : 'rgba(60,20,10,0.04)';
      ctx.fillRect(rand() * 512, rand() * 512, 2 + rand() * 8, 2 + rand() * 20);
    }

    return track(finalizeTexture(c, aniso, { repeatX: 4, repeatY: 2 }));
  })();

  const domeRoofBump = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);
    const ribs = 16;
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * step;
      const g = ctx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0, '#202020');
      g.addColorStop(0.14, '#f0f0f0');
      g.addColorStop(0.5, '#999999');
      g.addColorStop(0.86, '#e5e5e5');
      g.addColorStop(1, '#202020');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, step, 512);
    }
    return track(finalizeTexture(c, aniso, { srgb: false, repeatX: 4, repeatY: 2 }));
  })();

  // 3. Terracotta Clay Roof Tiles (Buildings 1, 2, and pavilions)
  const createRoofTile = (
    baseHex: string,
    lightHex: string,
    darkHex: string,
    seed: number,
    repeatX: number,
    repeatY: number,
  ) => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRandom(seed);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    const cols = 16;
    const rows = 16;
    const cw = 512 / cols;
    const rh = 512 / rows;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const y = r * rh;
        const shade = rand();
        ctx.fillStyle = shade > 0.65 ? lightHex : shade < 0.3 ? darkHex : baseHex;
        ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);

        // Tile vertical rib
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(x, y, 2, rh);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 2, y, 2, rh);

        // Bottom overlap shadow
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.fillRect(x, y + rh - 3, cw, 3);
      }
    }
    return track(finalizeTexture(c, aniso, { repeatX, repeatY }));
  };

  const terracottaTile = createRoofTile('#b55638', '#c66748', '#98442a', 303, 6, 3);
  const yellowTile = createRoofTile('#d6c670', '#e3d584', '#beae58', 304, 4, 2);

  const terracottaTileBump = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);
    const cols = 16;
    const rows = 16;
    const cw = 512 / cols;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const y = r * rh;
        const g = ctx.createLinearGradient(x, y, x + cw, y);
        g.addColorStop(0, '#383838');
        g.addColorStop(0.5, '#eaeaea');
        g.addColorStop(1, '#383838');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, cw, rh - 2);
        ctx.fillStyle = '#252525';
        ctx.fillRect(x, y + rh - 2, cw, 2);
      }
    }
    return track(finalizeTexture(c, aniso, { srgb: false, repeatX: 6, repeatY: 3 }));
  })();

  // 4. Slate Metal Corrugated Roof (North Hall / Strip buildings)
  const slateMetalRoof = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    ctx.fillStyle = '#4e545c';
    ctx.fillRect(0, 0, 512, 512);
    const ribs = 24;
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * step;
      const g = ctx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0, '#383e45');
      g.addColorStop(0.3, '#616872');
      g.addColorStop(0.7, '#4d535c');
      g.addColorStop(1, '#363b42');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, step, 512);
    }
    for (let y = 0; y < 512; y += 170) {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(0, y, 512, 2);
    }
    return track(finalizeTexture(c, aniso, { repeatX: 4, repeatY: 2 }));
  })();

  const slateMetalBump = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const ribs = 24;
    const step = 512 / ribs;
    for (let i = 0; i < ribs; i++) {
      const x = i * step;
      const g = ctx.createLinearGradient(x, 0, x + step, 0);
      g.addColorStop(0, '#2c2c2c');
      g.addColorStop(0.5, '#efefef');
      g.addColorStop(1, '#2c2c2c');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, step, 512);
    }
    return track(finalizeTexture(c, aniso, { srgb: false, repeatX: 4, repeatY: 2 }));
  })();

  // 5. Asphalt road texture
  const asphalt = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRandom(505);
    ctx.fillStyle = '#5c6168';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      const v = Math.floor(78 + rand() * 38);
      ctx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 5})`;
      ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    // Slight tire sheen streaks
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.fillRect(rand() * 512, 0, 12 + rand() * 18, 512);
    }
    return track(finalizeTexture(c, aniso, { repeatX: 4, repeatY: 8 }));
  })();

  // 6. Concrete plaza slabs
  const concrete = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRandom(606);
    ctx.fillStyle = '#d3cdc2';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5000; i++) {
      const v = Math.floor(188 + rand() * 34);
      ctx.fillStyle = `rgba(${v}, ${v - 4}, ${v - 11}, 0.28)`;
      ctx.fillRect(rand() * 512, rand() * 512, 3, 3);
    }
    ctx.strokeStyle = 'rgba(110, 105, 98, 0.28)';
    ctx.lineWidth = 2;
    for (let p = 0; p <= 512; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
    return track(finalizeTexture(c, aniso, { repeatX: 6, repeatY: 6 }));
  })();

  // 7. Ambient ground grass (softer warm tropical turf)
  const groundGrass = (() => {
    const [c, ctx] = makeCanvas(512, 512);
    const rand = seededRandom(707);
    ctx.fillStyle = '#628447';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8000; i++) {
      const g = Math.floor(110 + rand() * 48);
      const r = Math.floor(g * 0.72);
      const b = Math.floor(g * 0.5);
      ctx.fillStyle = `rgba(${r},${g},${b},0.34)`;
      ctx.fillRect(rand() * 512, rand() * 512, 4 + rand() * 8, 4 + rand() * 8);
    }
    return track(finalizeTexture(c, aniso, { repeatX: 16, repeatY: 16 }));
  })();

  // 8. Multipurpose court floor under the orange dome
  const courtFloor = (() => {
    const [c, ctx] = makeCanvas(1024, 512);
    ctx.fillStyle = '#8b9998';
    ctx.fillRect(0, 0, 1024, 512);

    // Outer painted concrete apron
    ctx.fillStyle = '#b4b8b5';
    ctx.fillRect(0, 0, 1024, 512);

    // Playing surface (cool slate blue-green classic Thai school dome court)
    const px = 86;
    const py = 54;
    const pw = 1024 - px * 2;
    const ph = 512 - py * 2;
    ctx.fillStyle = '#3f6e74';
    ctx.fillRect(px, py, pw, ph);

    // Court lines
    ctx.strokeStyle = 'rgba(245, 245, 240, 0.9)';
    ctx.lineWidth = 6;
    ctx.strokeRect(px + 12, py + 12, pw - 24, ph - 24);

    // Half-court
    ctx.beginPath();
    ctx.moveTo(512, py + 12);
    ctx.lineTo(512, py + ph - 12);
    ctx.stroke();

    // Center circle
    ctx.fillStyle = '#a8533b';
    ctx.beginPath();
    ctx.arc(512, 256, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Futsal/basketball arcs
    ctx.fillStyle = '#a8533b';
    ctx.beginPath();
    ctx.arc(px + 12, 256, 98, -Math.PI / 2, Math.PI / 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px + pw - 12, 256, 98, Math.PI / 2, Math.PI * 1.5);
    ctx.fill();
    ctx.stroke();

    // Inner badminton/volleyball lines subtle yellow
    ctx.strokeStyle = 'rgba(240, 210, 110, 0.55)';
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 130, py + 58, pw - 260, ph - 116);

    return track(finalizeTexture(c, aniso, { wrap: false }));
  })();

  // 9. Thai Flag
  const thaiFlag = (() => {
    const [c, ctx] = makeCanvas(256, 160);
    const stripes = [
      { y: 0, h: 26, color: '#a51931' },
      { y: 26, h: 27, color: '#f4f5f8' },
      { y: 53, h: 54, color: '#2d2a4a' },
      { y: 107, h: 27, color: '#f4f5f8' },
      { y: 134, h: 26, color: '#a51931' },
    ];
    for (const s of stripes) {
      ctx.fillStyle = s.color;
      ctx.fillRect(0, s.y, 256, s.h);
    }
    return track(finalizeTexture(c, aniso, { wrap: false }));
  })();

  // 10. Classroom recessed window wall strip
  const classroomWindowStrip = (() => {
    const [c, ctx] = makeCanvas(512, 128);
    // Warm cream interior plaster wall
    ctx.fillStyle = '#ddd7c9';
    ctx.fillRect(0, 0, 512, 128);

    // Lower baseboard wainscot
    ctx.fillStyle = '#c4beae';
    ctx.fillRect(0, 96, 512, 32);

    // Classroom wooden doorway + louvers + dark tinted glass windows
    const drawWindow = (x: number, w: number) => {
      ctx.fillStyle = '#253540';
      ctx.fillRect(x, 22, w, 58);
      // Sky reflection hint
      const g = ctx.createLinearGradient(x, 22, x, 80);
      g.addColorStop(0, 'rgba(130, 175, 200, 0.35)');
      g.addColorStop(1, 'rgba(30, 48, 58, 0.15)');
      ctx.fillStyle = g;
      ctx.fillRect(x + 2, 24, w - 4, 54);
      // Aluminum mullions
      ctx.strokeStyle = '#9aa3aa';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 22, w, 58);
      ctx.beginPath();
      ctx.moveTo(x + w / 2, 22);
      ctx.lineTo(x + w / 2, 80);
      ctx.moveTo(x, 51);
      ctx.lineTo(x + w, 51);
      ctx.stroke();
    };

    // Wooden double door
    ctx.fillStyle = '#6d4b34';
    ctx.fillRect(28, 22, 62, 102);
    ctx.strokeStyle = '#4f3524';
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 22, 62, 102);
    ctx.beginPath();
    ctx.moveTo(59, 22);
    ctx.lineTo(59, 124);
    ctx.stroke();
    // Transom glass above door
    ctx.fillStyle = '#314452';
    ctx.fillRect(32, 26, 54, 18);

    // Three classic classroom window bays
    drawWindow(116, 102);
    drawWindow(238, 102);
    drawWindow(360, 102);

    // Subtle upper beam shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 0, 512, 16);

    return track(finalizeTexture(c, aniso, { repeatX: 1, repeatY: 1 }));
  })();

  // 11. Warm brick wall (dome south stage/annex)
  const brickWall = (() => {
    const [c, ctx] = makeCanvas(256, 256);
    const rand = seededRandom(808);
    ctx.fillStyle = '#9d4b36';
    ctx.fillRect(0, 0, 256, 256);
    const bh = 16;
    const bw = 32;
    for (let y = 0; y < 256; y += bh) {
      const offset = (y / bh) % 2 === 0 ? 0 : bw / 2;
      for (let x = -bw; x < 256; x += bw) {
        const shade = 0.85 + rand() * 0.3;
        const r = Math.min(255, Math.floor(164 * shade));
        const g = Math.min(255, Math.floor(78 * shade));
        const b = Math.min(255, Math.floor(54 * shade));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x + offset + 1, y + 1, bw - 2, bh - 2);
      }
    }
    return track(finalizeTexture(c, aniso, { repeatX: 3, repeatY: 1 }));
  })();

  // 12. Thai school entrance sign
  const schoolSign = (() => {
    const [c, ctx] = makeCanvas(512, 128);
    ctx.fillStyle = '#f2ede2';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#9b3e28';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#8d301c';
    ctx.font = 'bold 42px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('โรงเรียนสามพรานวิทยา', 256, 54);
    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SAMPRAN WITTAYA SCHOOL', 256, 94);
    return track(finalizeTexture(c, aniso, { wrap: false }));
  })();

  return {
    footballPitch,
    domeRoof,
    domeRoofBump,
    terracottaTile,
    terracottaTileBump,
    yellowTile,
    slateMetalRoof,
    slateMetalBump,
    asphalt,
    concrete,
    groundGrass,
    courtFloor,
    thaiFlag,
    classroomWindowStrip,
    brickWall,
    schoolSign,
    dispose: () => {
      for (const tex of created) {
        tex.dispose();
      }
    },
  };
}
