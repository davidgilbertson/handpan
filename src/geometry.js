import { NOTES } from "./notes.js";

export function cells() {
  return NOTES.map((site) => {
    let polygon = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    for (const other of NOTES) {
      if (other === site) continue;
      const nx = other.x - site.x;
      const ny = other.y - site.y;
      const limit = (other.x ** 2 + other.y ** 2 - site.x ** 2 - site.y ** 2) / 2;
      const clipped = [];
      for (let i = 0; i < polygon.length; i++) {
        const a = polygon[i];
        const b = polygon[(i + 1) % polygon.length];
        const da = a[0] * nx + a[1] * ny - limit;
        const db = b[0] * nx + b[1] * ny - limit;
        if (da <= 0) clipped.push(a);
        if (da <= 0 !== db <= 0) {
          const t = da / (da - db);
          clipped.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        }
      }
      polygon = clipped;
    }
    return polygon;
  });
}

// The same smooth warp is applied to shared edges, so organic cells still tessellate.
export function warp(x, y) {
  return [
    x + 0.035 * Math.sin(Math.PI * x) * Math.sin(2 * Math.PI * y),
    y + 0.028 * Math.sin(Math.PI * y) * Math.sin(2 * Math.PI * x),
  ];
}

export function curvedPolygon(polygon) {
  const points = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    for (let step = 0; step < 16; step++) {
      const t = step / 16;
      points.push(warp(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])));
    }
  }
  return points;
}
