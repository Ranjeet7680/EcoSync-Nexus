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
  brushedMetalMap: THREE.CanvasTexture;
  louverBump: THREE.CanvasTexture;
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

        // Diamond-cut wafer corner bevel highlights
        ctx.fillStyle = "rgba(186, 230, 253, 0.22)";
        ctx.fillRect(x, y, 4, 4);
        ctx.fillRect(x + cellW - 4, y + cellH - 4, 4, 4);

        // Dual silver busbars
        ctx.fillStyle = "rgba(224, 242, 254, 0.5)";
        ctx.fillRect(x + cellW * 0.28, y, 1.5, cellH);
        ctx.fillRect(x + cellW * 0.72, y, 1.5, cellH);

        // Fine conductive micro-fingers
        ctx.fillStyle = "rgba(148, 163, 184, 0.18)";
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

  // 2. Natural Garden Grass Texture with subtle variegated blades
  const grassMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1D4B2D";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      const x = (i * 73) % w;
      const y = (i * 137) % h;
      const shade = i % 4 === 0 ? "#2D6A40" : i % 4 === 1 ? "#153A22" : i % 4 === 2 ? "#35784A" : "#225533";
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, 2, 3);
    }
  });
  grassMap.colorSpace = THREE.SRGBColorSpace;
  grassMap.repeat.set(6, 6);

  // 3. Textured Asphalt Road Surface + Aggregate Bump
  const asphaltMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1D2432";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      const x = (i * 59) % w;
      const y = (i * 97) % h;
      ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.045)" : i % 3 === 1 ? "rgba(0,0,0,0.16)" : "rgba(148,163,184,0.04)";
      ctx.fillRect(x, y, 2, 2);
    }
  });
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.repeat.set(6, 1);

  const asphaltBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3600; i++) {
      const x = (i * 43) % w;
      const y = (i * 89) % h;
      ctx.fillStyle = i % 2 === 0 ? "#9C9C9C" : "#646464";
      ctx.fillRect(x, y, 2, 2);
    }
  });
  asphaltBump.repeat.set(6, 1);

  // 4. Architectural Concrete / Stucco Plaster + Micro-Bump
  const concreteMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#E7E2DA";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      const x = (i * 47) % w;
      const y = (i * 113) % h;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.04)";
      ctx.fillRect(x, y, 3, 2);
    }
    ctx.strokeStyle = "rgba(100,116,139,0.1)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, 0, w, h / 2);
  });
  concreteMap.colorSpace = THREE.SRGBColorSpace;
  concreteMap.repeat.set(2, 2);

  const concreteBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const x = (i * 47) % w;
      const y = (i * 113) % h;
      ctx.fillStyle = i % 2 === 0 ? "#8E8E8E" : "#707070";
      ctx.fillRect(x, y, 3, 2);
    }
  });
  concreteBump.repeat.set(2, 2);

  // 5. Interlocking Architectural Stone Paver Tiles (Driveway & Walkway)
  const paverMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#3E4B5E";
    ctx.fillRect(0, 0, w, h);
    const step = 32;
    for (let y = 0; y < h; y += step) {
      const offset = ((y / step) % 2) * (step / 2);
      for (let x = -step; x < w + step; x += step) {
        const shade = ((x + y) / step) % 3 === 0 ? "#4E5E75" : ((x + y) / step) % 2 === 0 ? "#46556B" : "#3F4E63";
        ctx.fillStyle = shade;
        ctx.fillRect(x + offset + 1.5, y + 1.5, step - 3, step - 3);
      }
    }
  });
  paverMap.colorSpace = THREE.SRGBColorSpace;
  paverMap.repeat.set(3, 3);

  const paverBump = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#484848";
    ctx.fillRect(0, 0, w, h);
    const step = 32;
    ctx.fillStyle = "#A2A2A2";
    for (let y = 0; y < h; y += step) {
      const offset = ((y / step) % 2) * (step / 2);
      for (let x = -step; x < w + step; x += step) {
        ctx.fillRect(x + offset + 2, y + 2, step - 4, step - 4);
      }
    }
  });
  paverBump.repeat.set(3, 3);

  // 6. Indian Teak Wood Door / Pergola Grain
  const teakWoodMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#7C4A26";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? "#63381B" : "#925932";
      ctx.fillRect(x, 0, 3, h);
    }
  });
  teakWoodMap.colorSpace = THREE.SRGBColorSpace;

  // 7. Brushed Aluminum / Industrial Steel + Louver Bump
  const brushedMetalMap = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? "rgba(255,255,255,0.1)" : "rgba(15,23,42,0.08)";
      ctx.fillRect(0, y, w, 1);
    }
  });
  brushedMetalMap.colorSpace = THREE.SRGBColorSpace;

  const louverBump = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#787878";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) {
      ctx.fillStyle = "#B0B0B0";
      ctx.fillRect(0, y, w, 3);
      ctx.fillStyle = "#484848";
      ctx.fillRect(0, y + 3, w, 2);
    }
  });

  // 8. Procedural Cratered Moon Surface Texture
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

  // 9. City Skyline Glass Window Grid Texture
  const skylineWindowMap = makeCanvas(256, 512, (ctx, w, h) => {
    ctx.fillStyle = "#081224";
    ctx.fillRect(0, 0, w, h);
    const cols = 8;
    const rows = 20;
    const cw = w / cols;
    const ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const litSeed = (r * 13 + c * 7) % 11;
        if (litSeed < 4) {
          ctx.fillStyle = litSeed === 0 ? "#10D99A" : litSeed === 1 ? "#38BDF8" : "#FDE68A";
        } else {
          ctx.fillStyle = "#13233F";
        }
        ctx.fillRect(c * cw + 5, r * ch + 5, cw - 10, ch - 10);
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
    brushedMetalMap,
    louverBump,
    moonMap,
    skylineWindowMap,
  };
  return cachedSet;
}
