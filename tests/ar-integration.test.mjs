import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const [html, viewer, arController, gesture] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../assets/cell-viewer.js', import.meta.url), 'utf8'),
  readFile(new URL('../assets/ar-controller.js', import.meta.url), 'utf8'),
  readFile(new URL('../assets/gesture-controller.js', import.meta.url), 'utf8'),
]);
const assertions = [
  ['mantém um único canvas Three.js do laboratório', () => assert.equal((html.match(/id="cell-viewer-canvas"/g) || []).length, 1)],
  ['AR inicializa sessão no renderizador existente', () => assert.match(viewer, /renderer\.xr\.setSession\(session\)/)],
  ['posição depende de resultados reais de hit-test', () => { assert.match(viewer, /frame\.getHitTestResults\(arHitTestSource\)/); assert.match(viewer, /arLastHit = hit/); }],
  ['modelo GLB existente é anexado ao nó espacial compartilhado', () => { assert.match(viewer, /new GLTFLoader\(\)\.loadAsync/); assert.match(viewer, /arPlacementRoot\.add\(cellRoot\)/); }],
  ['comandos padrão de rotação e zoom mudam escala/orientação na sessão AR', () => { assert.match(viewer, /if \(arSession\) \{ rotateAR/); assert.match(viewer, /if \(arSession\) \{ updateARScale/); }],
  ['interface oferece estado de câmera, hit-test, posicionamento e encerramento', () => { for (const name of ['data-ar-support','data-ar-status','data-ar-place','data-ar-stop']) assert.ok(html.includes(name), name); }],
  ['alternativa externa declara limites de sincronização', () => assert.match(html, /não sincroniza seleção, desmontagem ou comandos do Interaction Manager/)],
  ['câmera de gestos é interrompida e bloqueada durante WebXR', () => { assert.match(arController, /stopHandCameraForAR/); assert.match(gesture, /Câmera reservada pela sessão AR/); }],
  ['biblioteca externa só é solicitada após clique deliberado', () => assert.match(arController, /fallbackButton\.addEventListener\('click', openExternalViewer\)/)],
];
for (const [label, run] of assertions) { run(); console.log(`✓ ${label}`); }
console.log(`Fase 7 · integração estática: ${assertions.length} verificações passaram; não substituem teste de WebXR em dispositivo físico.`);
