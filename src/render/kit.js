import * as T from "three";
export function kit() {
  const cache = new Map(),
    unit = new T.BoxGeometry();
  function mat(color, glow = false) {
    let id = color + ":" + glow;
    if (!cache.has(id))
      cache.set(
        id,
        glow
          ? new T.MeshBasicMaterial({ color })
          : new T.MeshStandardMaterial({ color, roughness: 0.78 }),
      );
    return cache.get(id);
  }
  function texture(paint, lit = true) {
    let c = document.createElement("canvas");
    c.width = c.height = 256;
    let t = c.getContext("2d");
    t.save();
    paint(t);
    t.restore();
    let map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return lit
      ? new T.MeshStandardMaterial({ map, roughness: 0.88 })
      : new T.MeshBasicMaterial({ map });
  }
  function boards(base, panels) {
    return texture((t) => {
      t.fillStyle = base;
      t.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1900; i++) {
        t.fillStyle = i % 2 ? "#ffffff0e" : "#0000001c";
        t.fillRect(
          Math.random() * 256,
          Math.random() * 256,
          panels ? 1 : Math.random() * 52,
          panels ? 42 : 1,
        );
      }
      t.fillStyle = "#160f1166";
      for (let i = 0; i < 256; i += 32) {
        if (panels) t.fillRect(i, 0, 2, 256);
        else {
          t.fillRect(0, i, 256, 2);
          t.fillRect((i * 3) % 256, i, 2, 32);
        }
      }
    });
  }
  function sign(text) {
    const id = "text:" + text;
    if (!cache.has(id))
      cache.set(
        id,
        texture((t) => {
          t.fillStyle = "#17282a";
          t.fillRect(0, 0, 256, 256);
          t.strokeStyle = "#d9b677";
          t.lineWidth = 7;
          t.strokeRect(6, 7, 244, 242);
          t.fillStyle = "#ffe1b3";
          t.font = "bold 59px sans-serif";
          t.textAlign = "center";
          t.scale(1, 2.4);
          t.fillText(text, 128, 73, 226);
        }, false),
      );
    return cache.get(id);
  }
  const floor = boards("#815943", false),
    wood = boards("#6c422c", true);
  const paper = texture((t) => {
    t.fillStyle = "#ebd9aa";
    t.fillRect(0, 0, 256, 256);
    t.fillStyle = "#9a3026";
    t.fillRect(22, 26, 110, 15);
    t.fillStyle = "#4b3127";
    for (let i = 0; i < 8; i++)
      t.fillRect(22, 67 + i * 20, 195 - (i % 3) * 35, 5);
  });
  const sky = texture((t) => {
    const c = t.createLinearGradient(0, 0, 0, 256);
    c.addColorStop(0, "#10233e");
    c.addColorStop(1, "#89b7ca");
    t.fillStyle = c;
    t.fillRect(0, 0, 256, 256);
    t.fillStyle = "#e2f5ff";
    t.beginPath();
    t.arc(164, 68, 24, 0, Math.PI * 2);
    t.fill();
    t.fillStyle = "#132530";
    for (let i = 0; i < 22; i++) {
      let x = i * 13;
      t.beginPath();
      t.moveTo(x - 25, 256);
      t.lineTo(x, 130 + Math.random() * 85);
      t.lineTo(x + 25, 256);
      t.fill();
    }
  }, false);
  function group(parent, x = 0, y = 0, z = 0, angle = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    parent.add(g);
    return g;
  }
  function box(parent, m, x, y, z, w, h, d, target) {
    const mesh = new T.Mesh(unit, m.isMaterial ? m : mat(m));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    if (target) mesh.userData.target = target;
    parent.add(mesh);
    return mesh;
  }
  return { mat, wood, floor, sky, paper, sign, group, box, unit };
}
