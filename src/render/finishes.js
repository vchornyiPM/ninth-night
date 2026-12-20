// Fixed seed keeps the wood grain stable without consuming gameplay randomness.
function noise(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function finishes(texture) {
  const oak = texture(
    (t) => {
      const rand = noise(912);
      const data = t.createImageData(512, 512);
      for (let y = 0; y < 512; y++)
        for (let x = 0; x < 512; x++) {
          const i = 4 * (512 * y + x);
          const u =
            x +
            3 * Math.sin(y * 0.015 + x * 0.029) +
            1.4 * Math.cos(y * 0.041 + x * 0.013);
          const knot = Math.hypot((x - 129) * 0.9, (y - 192) * 0.45);
          const grain =
            u * 0.46 +
            Math.sin(u * 0.078) * 3 +
            Math.sin(u * 0.29) +
            10 * Math.exp(-knot * 0.038);
          const shade =
            14 * Math.sin(grain) +
            7 * Math.cos(3 * grain) +
            10 * Math.sin(0.07 * u) +
            29 * (rand() - 0.5) -
            35 * Math.exp(-knot * 0.16);
          data.data.set(
            [117 + shade, 70 + shade * 0.75, 43 + shade * 0.5, 255],
            i,
          );
        }
      t.putImageData(data, 0, 0);
      for (let i = 0; i < 350; i++) {
        t.fillStyle = i % 2 ? "#f4cd9d24" : "#180f1455";
        t.fillRect(rand() * 512, rand() * 512, 0.3 + rand(), rand() * 36);
      }
      const edge = t.createLinearGradient(0, 0, 0, 512);
      edge.addColorStop(0, "#26150877");
      edge.addColorStop(0.09, "#0000");
      edge.addColorStop(0.76, "#0000");
      edge.addColorStop(1, "#170d09ac");
      t.fillStyle = edge;
      t.fillRect(0, 0, 512, 512);
    },
    true,
    512,
  );
  oak.bumpMap = oak.map;
  oak.bumpScale = 0.0018;
  oak.roughness = 0.64;
  const plates = new Map();
  function plaque(text) {
    if (!plates.has(text)) {
      const material = texture(
        (t) => {
          const rand = noise(431);
          const patina = t.createLinearGradient(0, 0, 1, 128);
          for (const [at, col] of [
            [0, "#56361e"],
            [0.08, "#f1d4a0"],
            [0.23, "#bf9159"],
            [0.6, "#d4b87b"],
            [0.94, "#947047"],
            [1, "#342619"],
          ])
            patina.addColorStop(at, col);
          t.fillStyle = patina;
          t.fillRect(0, 0, 512, 128);
          for (let i = 0; i < 850; i++) {
            t.fillStyle = i % 2 ? "#643b221f" : "#ffffeb25";
            t.fillRect(rand() * 512, rand() * 128, rand() * 100, rand());
          }
          t.lineWidth = 3;
          t.strokeStyle = "#513820";
          t.strokeRect(10, 10, 492, 108);
          t.font = "bold 70px Georgia, serif";
          t.textAlign = "center";
          t.textBaseline = "middle";
          t.fillStyle = "#f8dfa3";
          t.fillText(text, 257, 69, 387);
          t.fillStyle = "#271e19";
          t.fillText(text, 256, 66, 387);
          for (let i = 0; i < 500; i++) {
            t.fillStyle = i % 2 ? "#35291f66" : "#ffe6b35a";
            t.fillRect(rand() * 512, rand() * 128, rand() * 3, rand() * 2);
          }
          for (const x of [34, 478]) {
            t.fillStyle = "#503d29";
            t.beginPath();
            t.arc(x, 64, 11, 0, Math.PI * 2);
            t.fill();
            t.fillStyle = "#d6b376";
            t.beginPath();
            t.arc(x, 62, 8, 0, Math.PI * 2);
            t.fill();
            t.save();
            t.translate(x, 63);
            t.rotate(x === 34 ? 0.4 : -0.72);
            t.fillStyle = "#271c15";
            t.fillRect(-8, -2, 16, 4);
            t.restore();
          }
        },
        true,
        512,
        128,
      );
      material.metalness = 0.22;
      material.roughness = 0.51;
      material.map.anisotropy = 4;
      plates.set(text, material);
    }
    return plates.get(text);
  }
  const keypad = texture(
    (t) => {
      t.fillStyle = "#221f1c";
      t.fillRect(0, 0, 256, 384);
      t.font = "bold 49px monospace";
      t.textAlign = "center";
      for (let i = 0; i < 12; i++) {
        const x = 14 + 78 * (i % 3),
          y = 62 + 79 * Math.floor(i / 3);
        t.fillStyle = "#756049";
        t.fillRect(x, y, 70, 72);
        t.fillStyle = "#d6b987";
        t.fillRect(x, y, 68, 66);
        t.fillStyle = "#251a14";
        t.fillText("123456789*0#"[i], x + 34, y + 51);
      }
    },
    true,
    256,
    384,
  );
  return { oak, plaque, keypad };
}
