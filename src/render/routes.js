import { H } from "./house.js";
import { status } from "../game/routes.js";
import * as T from "three";
const tire = new T.TorusGeometry(0.23, 0.075, 10, 28);
const valve = new T.TorusGeometry(0.098, 0.014, 7, 24);
export function buildRoute(parent, r, k, events) {
  const { group, box, mat, wood, sign } = k;
  const garage = r.id === "garage",
    attic = r.id === "attic";
  const room = group(parent, r.x, 0, r.y, r.east ? Math.PI / 2 : 0);
  const wall = garage ? 0x4d6265 : attic ? wood : 0x39464a;
  const base = r.rise;
  const deck = group(room, 0, base, 2);
  const trim = 0x202629,
    brass = 0xc18a46;
  const plaque = box(room, sign(r.name), 0, 0.87, -0.018, 0.78, 0.164, 0.042);
  plaque.rotation.y = Math.PI;
  events.push((s) => (plaque.material = sign(s.L(r.name))));
  for (let i = 0; i < 12; i++) {
    const h = (base * (i + 0.5)) / 12,
      z = (i + 0.5) / 6;
    box(room, wood, 0, h - 0.049, z, 1, 0.098, 1 / 6);
    box(room, wall, 0, h + 1.106, z, 1, 0.06, 1 / 6);
  }
  for (const s of [-1, 1]) {
    box(
      room,
      wall,
      s * 0.55,
      0.54 + base / 2,
      1,
      0.1,
      1.15 + Math.abs(base),
      2,
    );
    box(deck, wall, s * 1, 0.61, -0.05, 1, 1.3, 0.1);
    box(deck, wall, s * 1.55, 0.61, 1.5, 0.1, 1.3, 3);
    for (let j = 0; j < 4; j++)
      box(deck, trim, s * 1.46, 0.57, 0.08 + j * 0.94, 0.08, 1.14, 0.08);
  }
  box(deck, attic ? k.floor : 0x454648, 0, -0.041, 1.5, 3, 0.08, 3);
  box(deck, wall, 0, 0.61, 3.05, 3, 1.3, 0.1);
  box(deck, wall, 0, attic ? 1.57 : 1.2, 1.5, 3, 0.08, 3);
  for (let j = 0; j < 4; j++) {
    const z = 0.18 + j * 0.88;
    if (attic) {
      for (const s of [-1, 1]) {
        box(deck, wood, s * 0.77, 1.23, z, 1.73, 0.11, 0.14).rotation.z =
          -s * 0.39;
        box(deck, wood, s * 0.77, 1.3, z, 1.73, 0.04, 0.89).rotation.z =
          -s * 0.39;
      }
      // Numbered constellations on the rafters, read from entrance to window.
      box(
        deck,
        sign(["I", "II", "III", "IV"][j] + "  " + r.labels[r.order[j]]),
        -0.03,
        1.105,
        z,
        0.48,
        0.175,
        0.038,
      ).rotation.y = Math.PI;
    } else box(deck, trim, 0, 1.105, z, 3, 0.07, 0.092);
  }
  const lamp = box(
    deck,
    mat(garage ? 0xffdc90 : attic ? 0xe4bc81 : 0x7adad7, true),
    0.68,
    1.04,
    1.43,
    0.47,
    0.03,
    0.095,
  );
  lamp.castShadow = false;
  if (garage) {
    for (let i = 0; i < 3; i++) {
      const wheel = new T.Mesh(tire, mat(0x15191c));
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(-1.43, 0.36, 0.57 + i * 0.68);
      deck.add(wheel);
    }
    for (let i = 0; i < 6; i++)
      box(
        deck,
        i % 2 ? 0xa57b35 : trim,
        1.47,
        0.36,
        0.6 + i * 0.32,
        0.04,
        0.16,
        0.28,
      );
  } else if (!attic) {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        box(
          deck,
          i === 1 ? 0x915638 : 0x426e69,
          s * 1.43,
          0.27 + i * 0.21,
          1.5,
          0.115,
          0.095,
          3,
        );
        for (let j = 0; j < 4; j++)
          box(
            deck,
            trim,
            s * 1.43,
            0.27 + i * 0.21,
            0.41 + j * 0.72,
            0.14,
            0.132,
            0.045,
          );
      }
  }
  if (garage) {
    // Safety stripes around the rolling door.
    for (let i = 0; i < 10; i++)
      for (const side of [-1, 1])
        box(
          deck,
          i % 2 ? brass : trim,
          -0.55 + side * 0.757,
          0.055 + 0.1 * i,
          2.944,
          0.074,
          0.1,
          0.062,
        );
  } else if (!attic) {
    for (const x of [-1.25, 0.16]) {
      box(deck, 0x95623c, x, 0.53, 2.886, 0.06, 1.04, 0.062);
      for (const y of [0.15, 0.48, 0.9])
        box(deck, trim, x, y, 2.886, 0.09, 0.055, 0.092);
    }
  }
  const gate = group(deck, -0.55, 0, 2.944);
  box(deck, k.sky, -0.55, 0.5, 2.98, 1.43, 0.99, 0.016, r);
  box(gate, attic ? wood : trim, 0, 0.5, 0, 1.44, 1, 0.044, r);
  for (let j = 0; j < 8; j++) {
    if (garage)
      box(gate, 0x697478, 0, 0.067 + j * 0.125, -0.033, 1.4, 0.109, 0.024, r);
    else
      box(
        gate,
        attic ? wood : 0x59645f,
        -0.63 + j * 0.18,
        0.5,
        -0.036,
        0.135,
        0.97,
        0.033,
        r,
      );
  }
  box(gate, brass, 0, 0.425, -0.075, 0.44, 0.041, 0.046, r);
  const title = box(gate, sign(r.name), 0, 0.76, -0.065, 0.82, 0.16, 0.025, r);
  title.rotation.y = Math.PI;
  const board = group(deck, 0.79, 0.51, 2.93, Math.PI);
  box(board, trim, 0, 0, 0, 1.16, 0.63, 0.065);
  const readout = box(
    board,
    sign(status(r)),
    0,
    0.18,
    0.042,
    1.04,
    0.185,
    0.022,
  );
  const buttons = r.buttons.map((button, i) => {
    const unit = group(board, (i - 1) * 0.36, -0.076, 0.054);
    const led = box(
      unit,
      mat(0xea7147, true),
      0,
      -0.158,
      0.02,
      0.146,
      0.028,
      0.022,
      button,
    );
    box(
      unit,
      garage ? brass : 0x396268,
      0,
      0,
      0.028,
      0.242,
      0.226,
      0.056,
      button,
    );
    box(unit, sign(r.labels[i]), 0, 0, 0.064, 0.175, 0.16, 0.018, button);
    if (!garage && !attic) {
      const wheel = new T.Mesh(valve, mat(0xcc5930));
      wheel.position.z = 0.081;
      wheel.userData.target = button;
      unit.add(wheel);
    }
    return { unit, led };
  });
  events.push((s) => {
    title.material = sign(s.L(r.name));
    readout.material = sign(s.L(status(r)));
    gate.position.y =
      s.motion?.obj === r && s.motion.kind === "escape" ? s.motion.t * 1.13 : 0;
    buttons.forEach(({ unit, led }, i) => {
      const on =
        r.solved || (attic ? r.order[r.count - 1] === i : r.bits & (1 << i));
      led.material = mat(on ? 0x64f3ad : 0xea7147, true);
      unit.position.z = on ? 0.041 : 0.054;
    });
  });
}
