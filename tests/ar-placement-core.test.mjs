import assert from 'node:assert/strict';
import { AR_SCALE_LIMITS, clampMeters, scaleForLongestSide, metersAfterFactor, getXRTranslation } from '../assets/ar-placement-core.js';
const cases = [
  ['usa tamanho didático inicial e limites inferiores/superiores', () => {
    assert.equal(clampMeters(0), AR_SCALE_LIMITS.minMeters);
    assert.equal(clampMeters(20), AR_SCALE_LIMITS.maxMeters);
    assert.equal(clampMeters(Number.NaN), AR_SCALE_LIMITS.initialMeters);
  }],
  ['converte dimensão do modelo para escala espacial', () => {
    assert.ok(Math.abs(scaleForLongestSide(10, 0.3) - 0.03) < 1e-12);
  }],
  ['rejeita modelo sem dimensão positiva', () => assert.throws(() => scaleForLongestSide(0), RangeError)],
  ['limita aumentos e reduções de escala', () => {
    assert.equal(metersAfterFactor(0.74, 2), AR_SCALE_LIMITS.maxMeters);
    assert.equal(metersAfterFactor(0.09, 0.1), AR_SCALE_LIMITS.minMeters);
  }],
  ['lê a translação de uma matriz XR e recusa dados inválidos', () => {
    const matrix = [1,0,0,0, 0,1,0,0, 0,0,1,0, 2.5,0.8,-1.2,1];
    assert.deepEqual(getXRTranslation(matrix), { x: 2.5, y: 0.8, z: -1.2 });
    assert.equal(getXRTranslation([1, 2, 3]), null);
  }],
];
for (const [label, run] of cases) { run(); console.log(`✓ ${label}`); }
console.log(`Fase 7 · escala/posicionamento: ${cases.length} verificações passaram.`);
