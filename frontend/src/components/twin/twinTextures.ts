import * as THREE from "three";

export interface TwinTextureSet {
  solarCellMap: THREE.CanvasTexture;
  solarCellBump: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  paverMap: THREE.CanvasTexture;
  paverBump: THREE.CanvasTexture;
  teakWoodMap: THREE.CanvasTexture;
  teakWoodBump: THREE.CanvasTexture;
  brushedMetalMap: THREE.CanvasTexture;
  louverBump: THREE.CanvasTexture;
  roofMetalMap: THREE.CanvasTexture;
  roofMetalBump: THREE.CanvasTexture;
  stoneCladdingMap: THREE.CanvasTexture;
  stoneCladdingBump: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  foliageMap: THREE.CanvasTexture;
  foliageBump: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  moonMap: THREE.CanvasTexture;
  skylineWindowMap: THREE.CanvasTexture;
}

let cachedSet: TwinTextureSet | null = null;

function makeCanvas(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    draw(ctx, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

export function getTwinTextures(): TwinTextureSet {
  if (cachedSet) return cachedSet;

  // 1. Monocrystalline Photovoltaic Solar Cell Grid + Busbars + Micro-fingers
  const solarCellMap = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#061024";
    ctx.fillRect(0, 0, w, h);
    const cols = 6;
    const rows = 10;
    const cw = w / cols;
    const ch = h / rows;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 2;
        const y = r * ch + 2;
        const cellW = cw - 4;
        const cellH = ch - 4;

        const grad = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
        grad.addColorStop(0, "#10326B");
        grad.addColorStop(0.5, "#0B1E42");
        grad.addColorStop(1, "#164085");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cellW, cellH);

        ctx.fillStyle = "rgba(186, 230, 253, 0.24)";
        ctx.fillRect(x, y, 4, 4);
        ctx.fillRect(x + cellW - 4, y + cellH - 4, 4, 4);

        ctx.fillStyle = "rgba(224, 242, 254, 0.54)";
        ctx.fillRect(x + cellW * 0.28, y, 1.5, cellH);
        ctx.fillRect(x + cellW * 0.72, y, 1.5, cellH);

        ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
        for (let k = 1; k < 6; k++) {
          ctx.fillRect(x, y + (cellH * k) / 6, cellW, 0.75);
        }
      }
    }
  });
  solarCellMap.colorSpace = THREE.SRGBColorSpace;

  const solarCellBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    const cols = 6;
    const rows = 10;
    const cw = w / cols;
    const ch = h / rows;
    ctx.strokeStyle = "#1E1E1E";
    ctx.lineWidth = 3;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, h);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * ch);
      ctx.lineTo(w, r * ch);
      ctx.stroke();
    }
  });

  // 2. Natural Garden Grass Texture with organic blades & clover patches
  const grassMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1D4B2D";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const x = (i * 73) % w;
      const y = (i * 137) % h;
      const shade = i % 4 === 0 ? "#2D6A40" : i % 4 === 1 ? "#153A22" : i % 4 === 2 ? "#35784A" : "#225533";
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, 2, 4);
    }
  });
  grassMap.colorSpace = THREE.SRGBColorSpace;
  grassMap.repeat.set(6, 6);

  // 3. Textured Asphalt Road Surface + Aggregate Bump
  const asphaltMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1D2432";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4800; i++) {
      const x = (i * 59) % w;
      const y = (i * 97) % h;
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.05)" : i % 3 === 1 ? "rgba(0,0,0,0.18)" : "rgba(148,163,184,0.05)";
      ctx.fillRect(x, y, 2, 2);
    }
  });
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.repeat.set(6, 1);

  const asphaltBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const x = (i * 43) % w;
      const y = (i * 89) % h;
      ctx.fillStyle = i % 2 === 0 ? "#A4A4A4" : "#5E5E5E";
      ctx.fillRect(x, y, 2, 2);
    }
  });
  asphaltBump.repeat.set(6, 1);

  // 4. Architectural Concrete / Stucco Plaster with Reveal Grooves + Micro-Bump
  const concreteMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#E6E0D6";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2800; i++) {
      const x = (i * 47) % w;
      const y = (i * 113) % h;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.055)";
      ctx.fillRect(x, y, 3, 2);
    }
    // Crisp architectural panel reveal seams
    ctx.strokeStyle = "rgba(71,85,105,0.18)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h / 2 - 2);
    ctx.strokeRect(1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
    ctx.strokeRect(w / 2 + 1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
  });
  concreteMap.colorSpace = THREE.SRGBColorSpace;
  concreteMap.repeat.set(2, 2);

  const concreteBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#848484";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      const x = (i * 47) % w;
      const y = (i * 113) % h;
      ctx.fillStyle = i % 2 === 0 ? "#969696" : "#6E6E6E";
      ctx.fillRect(x, y, 3, 2);
    }
    ctx.strokeStyle = "#3E3E3E";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1, 1, w - 2, h / 2 - 2);
    ctx.strokeRect(1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
    ctx.strokeRect(w / 2 + 1, h / 2 + 1, w / 2 - 2, h / 2 - 2);
  });
  concreteBump.repeat.set(2, 2);

  // 5. Interlocking Architectural Stone Paver Tiles (Driveway & Walkway)
  const paverMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#384456";
    ctx.fillRect(0, 0, w, h);
    const step = 32;
    for (let y = 0; y < h; y += step) {
      const offset = ((y / step) % 2) * (step / 2);
      for (let x = -step; x < w + step; x += step) {
        const shade = ((x + y) / step) % 3 === 0 ? "#53647B" : ((x + y) / step) % 2 === 0 ? "#495970" : "#404F65";
        ctx.fillStyle = shade;
        ctx.fillRect(x + offset + 1.5, y + 1.5, step - 3, step - 3);
      }
    }
  });
  paverMap.colorSpace = THREE.SRGBColorSpace;
  paverMap.repeat.set(3, 3);

  const paverBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#404040";
    ctx.fillRect(0, 0, w, h);
    const step = 32;
    ctx.fillStyle = "#AEAEAE";
    for (let y = 0; y < h; y += step) {
      const offset = ((y / step) % 2) * (step / 2);
      for (let x = -step; x < w + step; x += step) {
        ctx.fillRect(x + offset + 2, y + 2, step - 4, step - 4);
      }
    }
  });
  paverBump.repeat.set(3, 3);

  // 6. Indian Teak Wood Door / Pergola Grain + Bump
  const teakWoodMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#7C4A26";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? "#613619" : "#955A32";
      ctx.fillRect(x, 0, 3, h);
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = "rgba(40, 20, 8, 0.14)";
      ctx.fillRect((i * 29) % w, (i * 53) % h, 2, 18);
    }
  });
  teakWoodMap.colorSpace = THREE.SRGBColorSpace;

  const teakWoodBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? "#626262" : "#9A9A9A";
      ctx.fillRect(x, 0, 2, h);
    }
  });

  // 7. Brushed Aluminum / Industrial Steel + Louver Bump
  const brushedMetalMap = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? "rgba(255,255,255,0.12)" : "rgba(15,23,42,0.09)";
      ctx.fillRect(0, y, w, 1);
    }
  });
  brushedMetalMap.colorSpace = THREE.SRGBColorSpace;

  const louverBump = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#787878";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = "#B6B6B6";
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = "#424242";
      ctx.fillRect(0, y + 3, w, 2);
    }
  });

  // 8. Standing-Seam Architectural Roof Metal (Carport & Parapet)
  const roofMetalMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#202B3D";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = "#2E3D54";
      ctx.fillRect(x, 0, 2.5, h);
      ctx.fillStyle = "#161E2B";
      ctx.fillRect(x + 2.5, 0, 2, h);
    }
  });
  roofMetalMap.colorSpace = THREE.SRGBColorSpace;
  roofMetalMap.repeat.set(3, 2);

  const roofMetalBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#747474";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = "#C4C4C4";
      ctx.fillRect(x, 0, 3, h);
      ctx.fillStyle = "#484848";
      ctx.fillRect(x + 3, 0, 2, h);
    }
  });
  roofMetalBump.repeat.set(3, 2);

  // 9. Dark Slate Stone Cladding (Feature Pier & Plinth)
  const stoneCladdingMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E2736";
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 28;
      for (let x = -32; x < w + 32; x += 56) {
        const shade = ((r * 5 + x) % 3 === 0) ? "#293548" : "#222C3D";
        ctx.fillStyle = shade;
        ctx.fillRect(x + offset + 1.5, r * rh + 1.5, 53, rh - 3);
      }
    }
  });
  stoneCladdingMap.colorSpace = THREE.SRGBColorSpace;
  stoneCladdingMap.repeat.set(2, 3);

  const stoneCladdingBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#424242";
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 28;
      for (let x = -32; x < w + 32; x += 56) {
        ctx.fillStyle = ((r + x) % 2 === 0) ? "#A8A8A8" : "#929292";
        ctx.fillRect(x + offset + 2, r * rh + 2, 52, rh - 4);
      }
    }
  });
  stoneCladdingBump.repeat.set(2, 3);

  // 10. Organic Tree Bark & Leaf Foliage Textures
  const barkMap = makeCanvas(128, 256, (ctx, w, h) => {
    ctx.fillStyle = "#5A3E2E";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#422C1F" : "#6D4D3A";
      ctx.fillRect((i * 17) % w, (i * 31) % h, 3, 28);
    }
  });
  barkMap.colorSpace = THREE.SRGBColorSpace;

  const barkBump = makeCanvas(128, 256, (ctx, w, h) => {
    ctx.fillStyle = "#787878";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#484848" : "#AEAEAE";
      ctx.fillRect((i * 17) % w, (i * 31) % h, 3, 28);
    }
  });

  const foliageMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#2E6D4E";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const x = (i * 61) % w;
      const y = (i * 97) % h;
      ctx.fillStyle = i % 3 === 0 ? "#3E8E63" : i % 3 === 1 ? "#1E4F36" : "#52A877";
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3, (i % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  foliageMap.colorSpace = THREE.SRGBColorSpace;

  const foliageBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#686868";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      const x = (i * 61) % w;
      const y = (i * 97) % h;
      ctx.fillStyle = i % 2 === 0 ? "#B2B2B2" : "#525252";
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 3, (i % 6) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 11. Woven Carbon-Fiber Micro-Bump (EV Splitter & Trim)
  const carbonBump = makeCanvas(64, 64, (ctx, w, h) => {
    ctx.fillStyle = "#686868";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#9C9C9C";
    for (let y = 0; y < h; y += 4) {
      for (let x = (y % 8 === 0 ? 0 : 2); x < w; x += 4) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  });
  carbonBump.repeat.set(8, 8);

  // 12. Procedural Cratered Moon Surface Texture
  const moonMap = makeCanvas(512, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#D8E0EC");
    grad.addColorStop(0.5, "#C5D0E0");
    grad.addColorStop(1, "#DCE4F0");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const maria = [
      [140, 100, 62],
      [210, 130, 48],
      [330, 95, 58],
      [390, 150, 42],
      [95, 165, 36],
    ];
    for (const [mx, my, mr] of maria) {
      const mGrad = ctx.createRadialGradient(mx, my, mr * 0.1, mx, my, mr);
      mGrad.addColorStop(0, "rgba(110, 126, 148, 0.55)");
      mGrad.addColorStop(1, "rgba(110, 126, 148, 0)");
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 42; i++) {
      const cx = ((i * 83) % (w - 30)) + 15;
      const cy = ((i * 57) % (h - 30)) + 15;
      const r = 4 + (i % 6) * 3.2;
      ctx.fillStyle = "rgba(100, 116, 139, 0.35)";
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(248, 250, 252, 0.48)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx - 0.8, cy - 0.8, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  moonMap.colorSpace = THREE.SRGBColorSpace;

  // 13. High-Res Architectural Curtain-Wall Skyline Glass Facade
  const skylineWindowMap = makeCanvas(512, 1024, (ctx, w, h) => {
    ctx.fillStyle = "#0B172B";
    ctx.fillRect(0, 0, w, h);
    const cols = 16;
    const rows = 42;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      // Floor slab spandrel band
      ctx.fillStyle = "#11223D";
      ctx.fillRect(0, r * ch, w, 4);
      for (let c = 0; c < cols; c++) {
        const seed = (r * 17 + c * 11 + r * c) % 19;
        let fill = "#162C4D";
        if (seed === 0 || seed === 7) fill = "#0E7490";
        else if (seed === 2) fill = "#10B981";
        else if (seed === 5 || seed === 11) fill = "#93C5FD";
        else if (seed === 9) fill = "#FDE68A";
        else if (seed % 3 === 0) fill = "#1E3A63";
        ctx.fillStyle = fill;
        ctx.fillRect(c * cw + 2.5, r * ch + 5, cw - 5, ch - 7);
      }
    }
  });
  skylineWindowMap.colorSpace = THREE.SRGBColorSpace;

  cachedSet = {
    solarCellMap,
    solarCellBump,
    grassMap,
    asphaltMap,
    asphaltBump,
    concreteMap,
    concreteBump,
    paverMap,
    paverBump,
    teakWoodMap,
    teakWoodBump,
    brushedMetalMap,
    louverBump,
    roofMetalMap,
    roofMetalBump,
    stoneCladdingMap,
    stoneCladdingBump,
    barkMap,
    barkBump,
    foliageMap,
    foliageBump,
    carbonBump,
    moonMap,
    skylineWindowMap,
  };
  return cachedSet;
}
