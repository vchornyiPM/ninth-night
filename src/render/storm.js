import { weather } from "../game/atmosphere.js";
// A single animated texture feeds all instanced panes on both floors.
export function storm(sky, lamp) {
  const ctx = sky.map.image.getContext("2d");
  const initial = lamp.color.clone();
  let previous = -1,
    enabled;
  const { sin, cos } = Math;
  function path(points) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  return (time, flashes) => {
    const { flash, power, index } = weather(time, flashes);
    lamp.color.copy(initial).multiplyScalar(power);
    const frame = Math.floor(time * 24);
    if (previous === frame && enabled === flashes) return { flash, power };
    previous = frame;
    enabled = flashes;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#101a34");
    grad.addColorStop(0.72, "#536f90");
    grad.addColorStop(1, "#243850");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 34; i++) {
      const x = ((i * 93 + time * 3) % 400) - 70,
        y = 32 + 24 * sin(i * 7) + i * 0.83;
      ctx.fillStyle = "rgba(7,17,37,.16)";
      ctx.beginPath();
      ctx.ellipse(x, y, 67, 13 + 7 * cos(i), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (flash > 0.008) {
      ctx.fillStyle = "rgba(185,217,255," + flash + ")";
      ctx.fillRect(0, 0, 256, 256);
      ctx.save();
      ctx.translate(74 + index * 29, 0);
      ctx.scale(index % 2 ? -1 : 1, 1);
      ctx.strokeStyle = "rgba(242,252,255," + Math.min(1, flash * 3) + ")";
      ctx.shadowColor = "#8ecaff";
      ctx.shadowBlur = 9;
      ctx.lineWidth = 2;
      path([
        [0, -2],
        [-8, 21],
        [4, 32],
        [-15, 59],
        [-10, 65],
        [-21, 78],
        [-4, 76],
        [-15, 106],
        [-8, 110],
        [-32, 154],
        [-31, 167],
        [-47, 204],
      ]);
      ctx.lineWidth = 0.9;
      path([
        [-15, 59],
        [-38, 73],
        [-43, 91],
        [-69, 110],
      ]);
      path([
        [-8, 110],
        [9, 123],
        [11, 142],
        [33, 163],
      ]);
      ctx.restore();
    }
    for (let i = 0; i < 20; i++) {
      const x = i * 14,
        y = 112 + 57 * (1 + sin(7 * i));
      ctx.fillStyle = i % 2 ? "#0e1a29" : "#192a3b";
      for (let j = 0; j < 7; j++) {
        const w = 4 + j * 3;
        ctx.beginPath();
        ctx.moveTo(x, y + j * 17);
        ctx.lineTo(x - w, y + 33 + j * 17);
        ctx.lineTo(x + w, y + 33 + j * 17);
        ctx.fill();
      }
    }
    ctx.lineWidth = 0.85;
    for (let i = 0; i < 148; i++) {
      const y = ((i * 113 + time * (165 + (i % 7) * 26)) % 290) - 20,
        x = (i * 67 + 280 - y * 0.19 + sin(i * 13) * 11) % 280;
      ctx.strokeStyle = i % 3 ? "#c5e1ff42" : "#d6ecff78";
      path([
        [x, y],
        [x - 2, y + 7 + (i % 9)],
      ]);
    }
    sky.map.needsUpdate = true;
    return { flash, power };
  };
}
