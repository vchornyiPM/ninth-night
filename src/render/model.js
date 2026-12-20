import * as T from "three";
const sphere = new T.SphereGeometry(1, 20, 14);
export function mesh(parent, material, geometry, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function oval(p, m, x, y, z, w, h, d) {
  const a = mesh(p, m, sphere, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
// Horizontal elliptical sections, ordered from bottom to top.
export function form(p, m, rows, n = 24) {
  const pos = [],
    uv = [],
    indices = [];
  rows.forEach(([y, w, d, z = 0, x = 0], j) => {
    for (let i = 0; i < n; i++) {
      let a = (i * 2 * Math.PI) / n,
        b = j * n + i,
        c = j * n + ((i + 1) % n);
      pos.push(x + w * Math.cos(a), y, z + d * Math.sin(a));
      uv.push(i / n, j / (rows.length - 1));
      if (j) indices.push(b - n, b, c - n, c - n, b, c);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return mesh(p, m, g);
}
export function fiber(color, strength) {
  const bytes = new Uint8Array(256 * 256 * 4);
  let seed = 127;
  for (let i = 0; i < bytes.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v =
      150 + (seed >>> 26) + (i >= 1024 ? (bytes[i - 1024] - 175) * 0.78 : 0);
    bytes.fill(Math.min(255, v), i, i + 3);
    bytes[i + 3] = 255;
  }
  const map = new T.DataTexture(bytes, 256, 256);
  map.needsUpdate = true;
  map.magFilter = T.LinearFilter;
  return new T.MeshStandardMaterial({
    color,
    map,
    bumpMap: map,
    bumpScale: strength,
    roughness: 0.83,
  });
}
