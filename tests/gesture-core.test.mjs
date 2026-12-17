import assert from 'node:assert/strict';
import { classifyHand, mirroredClientPoint, smoothPoint, StableGestureGate, zoomFactor } from '../assets/gesture-core.js';

function hand({ extended = [], pinch = false } = {}) {
  const points = Array.from({ length: 21 }, () => ({ x: .5, y: .5, z: 0 }));
  for (const [tip, joint] of [[8, 6], [12, 10], [16, 14], [20, 18]]) points[tip].y = extended.includes(tip) ? .25 : .72;
  points[8] = extended.includes(8) ? { x: .51, y: .25, z: 0 } : { x: .55, y: .72, z: 0 };
  points[4] = pinch ? { x: points[8].x + .003, y: points[8].y + .003, z: 0 } : { x: .15, y: .51, z: 0 };
  return points;
}

assert.equal(classifyHand(hand({ extended: [8] })).gesture, 'point');
assert.equal(classifyHand(hand({ extended: [8, 12, 16, 20] })).gesture, 'open');
assert.equal(classifyHand(hand({ pinch: true })).gesture, 'pinch');
assert.equal(classifyHand([]), null);
const gate = new StableGestureGate(3);
assert.equal(gate.update('pinch'), '');
assert.equal(gate.update('pinch'), '');
assert.equal(gate.update('pinch'), 'pinch');
assert.equal(gate.update('open'), 'pinch');
gate.reset();
assert.equal(gate.update('open'), '');
assert.deepEqual(smoothPoint(null, { x: 1, y: 0 }), { x: 1, y: 0 });
assert.deepEqual(smoothPoint({ x: 0, y: 0 }, { x: 1, y: 1 }, .5), { x: .5, y: .5 });
assert.deepEqual(mirroredClientPoint({ x: .25, y: .5 }, { left: 10, top: 20, width: 200, height: 100 }), { x: 160, y: 70 });
assert.equal(zoomFactor(1, 1.2), .94);
assert.equal(zoomFactor(1, .8), 1.06);
assert.equal(zoomFactor(1, 1.02), 1);
console.log('11/11 testes unitários da lógica de gestos passaram.');
