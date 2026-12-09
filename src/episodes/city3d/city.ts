import { random } from "remotion";
import { Bldg, canvasTexture, Palm } from "./kit";

// Procedural city layouts in metres, plus a painted street-map texture for the ground.

export type CityOpts = {
  seed: string;
  half: number; // the map covers -half..half on x and z
  pitch: number; // distance between street centre lines
  street: number; // street width
  water: (x: number, z: number) => boolean;
  beach?: (x: number, z: number) => boolean;
  park?: (x: number, z: number) => boolean;
  keepClear?: (x: number, z: number) => boolean; // e.g. a motorway corridor
  height: (x: number, z: number) => number;
};

export type City = { opts: CityOpts; buildings: Bldg[]; palms: Palm[]; lamps: [number, number][] };

export const makeCity = (o: CityOpts): City => {
  const buildings: Bldg[] = [];
  const lamps: [number, number][] = [];
  const n = Math.floor(o.half / o.pitch);
  const blockLen = o.pitch - o.street;
  for (let i = -n; i < n; i++) {
    for (let j = -n; j < n; j++) {
      const bx = i * o.pitch + o.pitch / 2;
      const bz = j * o.pitch + o.pitch / 2;
      if (o.water(bx, bz) || o.park?.(bx, bz)) continue;
      for (let a = 0; a < 2; a++) {
        for (let b = 0; b < 2; b++) {
          const k = `${o.seed}${i},${j},${a},${b}`;
          if (random(`e${k}`) < 0.08) continue;
          const lot = (blockLen - 6) / 2;
          const w = lot * (0.72 + random(`w${k}`) * 0.24);
          const d = lot * (0.72 + random(`d${k}`) * 0.24);
          const x = bx + (a - 0.5) * (lot + 6) + (random(`x${k}`) - 0.5) * 3;
          const z = bz + (b - 0.5) * (lot + 6) + (random(`z${k}`) - 0.5) * 3;
          if (o.water(x, z) || o.beach?.(x, z) || o.keepClear?.(x, z)) continue;
          const h = Math.max(6, o.height(x, z) * (0.45 + random(`h${k}`) * 0.85));
          buildings.push({ x, z, w, d, h, tint: 0.82 + random(`t${k}`) * 0.3 });
        }
      }
      if ((i + j) % 2 === 0) lamps.push([i * o.pitch + o.street * 0.62, j * o.pitch + o.street * 0.62]);
    }
  }
  return { opts: o, buildings, palms: [], lamps };
};

export type MapColours = { land: string; block: string; road: string; line: string; water: string; waterDeep: string; sand: string; park: string };

// Paint the street map (R² canvas, 2048 by default) for the whole city
export const mapTexture = (city: City, c: MapColours, extra?: (ctx: CanvasRenderingContext2D, px: (v: number) => number) => void, R = 2048) =>
  canvasTexture(`map-${city.opts.seed}-${R}-${Object.values(c).join("")}`, R, R, (ctx) => {
    const o = city.opts;
    const S = R / (o.half * 2);
    const px = (v: number) => (v + o.half) * S;
    ctx.fillStyle = c.land;
    ctx.fillRect(0, 0, R, R);
    // blocks (pavement)
    const n = Math.floor(o.half / o.pitch);
    for (let i = -n; i < n; i++) {
      for (let j = -n; j < n; j++) {
        const x0 = i * o.pitch + o.street / 2;
        const z0 = j * o.pitch + o.street / 2;
        const bx = x0 + (o.pitch - o.street) / 2;
        const bz = z0 + (o.pitch - o.street) / 2;
        ctx.fillStyle = o.park?.(bx, bz) ? c.park : c.block;
        ctx.fillRect(px(x0), px(z0), (o.pitch - o.street) * S, (o.pitch - o.street) * S);
        if (o.park?.(bx, bz)) {
          ctx.fillStyle = "rgba(0,0,0,0.12)";
          for (let t = 0; t < 14; t++) {
            ctx.beginPath();
            ctx.arc(px(x0 + random(`pt${i}${j}${t}`) * (o.pitch - o.street)), px(z0 + random(`pz${i}${j}${t}`) * (o.pitch - o.street)), 3 + random(`pr${i}${j}${t}`) * 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    // lane markings down the middle of each street
    ctx.strokeStyle = c.line;
    ctx.lineWidth = (1.2 * R) / 2048;
    ctx.setLineDash([(6 * R) / 2048, (8 * R) / 2048]);
    for (let i = -n; i <= n; i++) {
      ctx.beginPath();
      ctx.moveTo(px(i * o.pitch), 0);
      ctx.lineTo(px(i * o.pitch), R);
      ctx.moveTo(0, px(i * o.pitch));
      ctx.lineTo(R, px(i * o.pitch));
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // water and beach, sampled every 2px
    for (let y = 0; y < R; y += 2) {
      for (let x = 0; x < R; x += 2) {
        const wx = x / S - o.half;
        const wz = y / S - o.half;
        if (o.water(wx, wz)) {
          ctx.fillStyle = (x + y) % 6 === 0 ? c.waterDeep : c.water;
          ctx.fillRect(x, y, 2, 2);
        } else if (o.beach?.(wx, wz)) {
          ctx.fillStyle = c.sand;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    extra?.(ctx, px);
  });

// ---------- the GTA city: a sunset coast with an island, a causeway and palm-lined beach roads ----------
export const coastX = (z: number) => 430 + 60 * Math.sin(z / 260);
const island = (x: number, z: number) => x > 620 && x < 820 && z > -640 && z < 260 && Math.hypot((x - 720) / 100, Math.max(0, Math.abs(z + 190) - 350) / 100) < 1;
const causeway = (x: number, z: number) => z > -176 && z < -150 && x > 400 && x < 640;
export const GTA_CITY = (() => {
  const water = (x: number, z: number) => x > coastX(z) && !island(x, z) && !causeway(x, z);
  const beach = (x: number, z: number) => (!water(x, z) && x > coastX(z) - 46 && x <= coastX(z) + 5) || (island(x, z) && x > 780);
  const city = makeCity({
    seed: "vc",
    half: 1100,
    pitch: 110,
    street: 20,
    water,
    beach,
    park: (x, z) => Math.hypot(x + 330, z - 220) < 120,
    height: (x, z) => {
      if (island(x, z)) return 55;
      const d = Math.hypot(x - 120, z + 260);
      return 22 + 190 * Math.exp(-(d * d) / (2 * 300 * 300));
    },
  });
  // palms along the beach road and the island
  for (let z = -1000; z < 1000; z += 26) {
    const x = coastX(z) - 52;
    if (!water(x, z)) city.palms.push({ x, z, h: 9 + random(`ph${z}`) * 4, lean: (random(`pl${z}`) - 0.5) * 0.25, rot: random(`pr${z}`) * 6.28 });
  }
  for (let z = -600; z < 240; z += 30) city.palms.push({ x: 770, z, h: 9 + random(`ih${z}`) * 3, lean: 0.12, rot: random(`ir${z}`) * 6.28 });
  return city;
})();
export const GTA_MAP_COLOURS: MapColours = {
  land: "#2A2B31",
  block: "#55565C",
  road: "#2A2B31",
  line: "rgba(235,235,240,0.55)",
  water: "#0F4A5E",
  waterDeep: "#0D4255",
  sand: "#C9B48C",
  park: "#2E5C3A",
};

// ---------- London for the Google Maps episode: grey-brick blocks, the river, a motorway kept clear ----------
export const LONDON_K = 3; // the motorway model is built in units of 3 m
export const londonCity = (corridor: (x: number, z: number) => boolean) => {
  const river = (x: number, z: number) => {
    const c = 560 + 110 * Math.sin(x / 290);
    return z > c - 55 && z < c + 55;
  };
  return makeCity({
    seed: "ldn",
    half: 1100,
    pitch: 95,
    street: 18,
    water: river,
    park: (x, z) => Math.hypot(x + 420, z + 380) < 130 || Math.hypot(x - 520, z - 260) < 90,
    keepClear: corridor,
    height: (x, z) => {
      const d = Math.hypot(x + 260, z - 330);
      return 16 + 80 * Math.exp(-(d * d) / (2 * 220 * 220));
    },
  });
};
export const LONDON_MAP_COLOURS: MapColours = {
  land: "#3B3E46",
  block: "#7B7D83",
  road: "#3B3E46",
  line: "rgba(250,250,252,0.65)",
  water: "#3D6E8C",
  waterDeep: "#386786",
  sand: "#9A8F78",
  park: "#4E7A52",
};
