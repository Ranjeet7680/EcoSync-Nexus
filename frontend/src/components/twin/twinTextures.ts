import * as THREE from "three";

export interface TwinTextureSet {
  solarCellMap: THREE.CanvasTexture;
  solarCellBump: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  concreteMap: THREE.CanvasTexture;
  teakWoodMap: THREE.CanvasTexture;
  brushedMetalMap: THREE.CanvasTexture;
}

let cachedSet: TwinTextureSet | null = null;

function makeCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): THREE.CanvasTexture {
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

  // 1. Monocrystalline Photovoltaic Solar Cell Grid + Busbars
  const solarCellMap = makeCanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#08142B";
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
        grad.addColorStop(0, "#0F2957");
        grad.addColorStop(0.5, "#0B1D3F");
        grad.addColorStop(1, "#12346E");
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cellW, cellH);

        // Silver micro-fingers & main busbars
        ctx.fillStyle = "rgba(186, 230, 253, 0.38)";
        ctx.fillRect(x + cellW * 0.28, y, 1.4, cellH);
        ctx.fillRect(x + cellW * 0.72, y, 1.4, cellH);

        ctx.fillStyle = "rgba(148, 163, 184, 0.16)";
        for (let k = 1; k < 5; k++) {
          ctx.fillRect(x, y + (cellH * k) / 5, cellW, 0.7);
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
    ctx.strokeStyle = "#202020";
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

  // 2. Natural Garden Grass Texture
  const grassMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1F4D2E";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const x = ((i * 73) % w);
      const y = ((i * 137) % h);
      const shade = i % 3 === 0 ? "#2A633C" : i % 3 === 1 ? "#173D24" : "#347247";
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, 2, 3);
    }
  });
  grassMap.colorSpace = THREE.SRGBColorSpace;
  grassMap.repeat.set(6, 6);

  // 3. Asphalt Road Surface Texture
  const asphaltMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#1E2430";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3200; i++) {
      const x = (i * 59) % w;
      const y = (i * 97) % h;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.12)";
      ctx.fillRect(x, y, 2, 2);
    }
  });
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.repeat.set(6, 1);

  // 4. Architectural Concrete Plaster Texture
  const concreteMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#E5E0D8";
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const x = (i * 47) % w;
      const y = (i * 113) % h;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.03)";
      ctx.fillRect(x, y, 3, 2);
    }
    ctx.strokeStyle = "rgba(100,116,139,0.08)";
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, w, h / 2);
  });
  concreteMap.colorSpace = THREE.SRGBColorSpace;
  concreteMap.repeat.set(2, 2);

  // 5. Indian Teak Wood Door / Pergola Grain
  const teakWoodMap = makeCanvas(256, 256, (ctx, w, h) => {
    ctx.fillStyle = "#7C4A26";
    ctx.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? "#663A1C" : "#8F5730";
      ctx.fillRect(x, 0, 3, h);
    }
  });
  teakWoodMap.colorSpace = THREE.SRGBColorSpace;

  // 6. Brushed Aluminum / Steel Metal
  const brushedMetalMap = makeCanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#94A3B8";
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.07)";
      ctx.fillRect(0, y, w, 1);
    }
  });
  brushedMetalMap.colorSpace = THREE.SRGBColorSpace;

  cachedSet = {
    solarCellMap,
    solarCellBump,
    grassMap,
    asphaltMap,
    concreteMap,
    teakWoodMap,
    brushedMetalMap,
  };
  return cachedSet;
}
