import * as THREE from './three.module.js';
import { OrbitControls } from './three-addons/controls/OrbitControls.js';
import { GLTFLoader } from './three-addons/loaders/GLTFLoader.js';
import { InteractionManager } from './interaction-manager.js';
import { AR_SCALE_LIMITS, metersAfterFactor, scaleForLongestSide } from './ar-placement-core.js';

const stage = document.querySelector('.workspace-stage');
const canvas = document.querySelector('#cell-viewer-canvas');
if (!stage || !canvas) throw new Error('Área do visualizador BIOVERSO não encontrada.');

const status = stage.querySelector('[data-viewer-status]');
const statusText = stage.querySelector('[data-viewer-status-text]');
const loadingPanel = stage.querySelector('[data-viewer-loading]');
const errorPanel = stage.querySelector('[data-viewer-error]');
const structureList = document.querySelector('[data-structure-list]');
const detailPanel = document.querySelector('.structure-detail');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
camera.position.set(6.2, 3.9, 7.4);
camera.lookAt(0, 0, 0);

let renderer;
let controls;
let cellRoot = null;
let structureGroups = {};
let structureData = [];
let referenceData = [];
let selectedId = null;
let animationFrame = 0;
let activeMotion = null;
let manager = null;
let explosionAmount = 0;
let isolationMode = null;
let isolationVisibility = null;
let structureOpacity = {};
let manualExplosion = {};
let highlightContextEnabled = false;
let idsVisible = false;
let guidedSequenceToken = 0;
let restoringState = false;
let gestureInputActive = false;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const pointerStart = new Map();
const initialCamera = { position: camera.position.clone(), target: new THREE.Vector3(0, 0, 0) };
const arPlacementRoot = new THREE.Group();
arPlacementRoot.name = 'bioverso_ar_placement_root';
scene.add(arPlacementRoot);
let arSession = null, arReferenceSpace = null, arViewerSpace = null, arHitTestSource = null, arLastHit = null;
let arAnchor = null, arPlaced = false, arPoseMatrix = null, arScaleMeters = AR_SCALE_LIMITS.initialMeters;
let arModelLongestSide = 1, arUserRotation = { x: 0, y: 0 }, arCameraBeforeSession = null;
let arLastHitAt = 0, arLastFrameAt = 0, arLastStatusKey = '';
const arReticle = new THREE.Mesh(new THREE.RingGeometry(0.045, 0.065, 40), new THREE.MeshBasicMaterial({ color: 0x21d6a2, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
arReticle.name = 'bioverso_ar_hit_test_reticle';
arReticle.visible = false;
scene.add(arReticle);
const arReticlePlaneFix = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

const ambient = new THREE.HemisphereLight(0x9bd9dc, 0x06111e, 2.0);
scene.add(ambient);
const keyLight = new THREE.DirectionalLight(0xc8f4ff, 2.35);
keyLight.position.set(4.5, 6, 7);
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x21d6a2, 38, 16, 2);
rimLight.position.set(-4, 1.7, -3.5);
scene.add(rimLight);
const fillLight = new THREE.PointLight(0x438bff, 22, 13, 2);
fillLight.position.set(3, -3, 3.5);
scene.add(fillLight);

function setStatus(message, kind = 'ready') {
  if (statusText) statusText.textContent = message;
  if (status) status.dataset.state = kind;
}

function emitARStatus(code, message, state = 'ready') {
  const key = `${code}:${message}`;
  if (key === arLastStatusKey) return;
  arLastStatusKey = key;
  window.dispatchEvent(new CustomEvent('bioverso:ar-status', { detail: { code, message, state } }));
}

function applyARPose(matrix) {
  if (!matrix) return;
  arPoseMatrix = Array.from(matrix);
  const pose = new THREE.Matrix4().fromArray(arPoseMatrix);
  arPlacementRoot.position.setFromMatrixPosition(pose);
  const baseQuaternion = new THREE.Quaternion().setFromRotationMatrix(pose);
  const userRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(arUserRotation.x, arUserRotation.y, 0, 'YXZ'));
  arPlacementRoot.quaternion.copy(baseQuaternion).multiply(userRotation);
  arPlacementRoot.scale.setScalar(arScaleMeters / arModelLongestSide);
  arPlacementRoot.updateMatrixWorld(true);
}

function updateARFrame(frame) {
  if (!arSession || !frame || !arReferenceSpace) return;
  arLastFrameAt = performance.now();
  const viewerPose = frame.getViewerPose(arReferenceSpace);
  if (!viewerPose) {
    emitARStatus('tracking-lost', 'Rastreamento temporariamente perdido. Mova o aparelho devagar para recuperar a localização.', 'busy');
    return;
  }
  if (arPlaced && arAnchor) {
    const anchorPose = frame.getPose(arAnchor.anchorSpace, arReferenceSpace);
    if (anchorPose) {
      applyARPose(anchorPose.transform.matrix);
      emitARStatus('tracking-stable', 'Célula posicionada e acompanhando a âncora espacial do aparelho.', 'active');
    } else emitARStatus('tracking-lost', 'A âncora não está sendo rastreada neste quadro. Mova o aparelho lentamente ou reposicione a célula.', 'busy');
    return;
  }
  if (arPlaced) {
    emitARStatus('tracking-stable', 'Célula posicionada no espaço de referência WebXR. A estabilidade depende do rastreamento do aparelho.', 'active');
    return;
  }
  let hits = [];
  try { if (arHitTestSource) hits = frame.getHitTestResults(arHitTestSource) || []; } catch {}
  const hit = hits[0];
  const pose = hit?.getPose(arReferenceSpace);
  if (hit && pose) {
    arLastHit = hit;
    arLastHitAt = arLastFrameAt;
    arReticle.position.setFromMatrixPosition(new THREE.Matrix4().fromArray(pose.transform.matrix));
    const hitRotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().fromArray(pose.transform.matrix));
    arReticle.quaternion.copy(hitRotation).multiply(arReticlePlaneFix);
    arReticle.visible = true;
    emitARStatus('surface-found', 'Superfície detectada pelo hit-test real. Toque em “Posicionar célula” para ancorá-la aqui.', 'ready');
  } else {
    arLastHit = null;
    arReticle.visible = false;
    if (performance.now() - arLastHitAt > 2200) emitARStatus('searching-surface', 'Ainda não encontrei uma superfície. Movimente o aparelho lentamente, enquadrando uma mesa bem iluminada.', 'busy');
  }
}

function selectStructureAtRay(origin, direction) {
  if (!cellRoot) return false;
  cellRoot.updateMatrixWorld(true);
  raycaster.set(origin, direction);
  const candidates = [];
  for (const hit of raycaster.intersectObject(cellRoot, true)) {
    let node = hit.object;
    while (node && node !== cellRoot) {
      const id = node.userData.bioversoId || (structureData.some((item) => item.id === node.name) ? node.name : null);
      if (id && structureGroups[id] && structureGroups[id].visible) { candidates.push({ id, distance: hit.distance }); break; }
      node = node.parent;
    }
  }
  const specific = new Set(['chromosomal_dna', 'nucleoid', 'ribosomes', 'plasmids', 'flagellum', 'fimbriae', 'pili']);
  const selected = candidates.find((item) => specific.has(item.id))?.id || candidates[0]?.id;
  return selected ? selectStructure(selected) : false;
}

async function placeAtCurrentHit() {
  if (!arSession || !arLastHit || !arReferenceSpace) {
    emitARStatus('no-surface', 'Ainda não há superfície detectada. Aguarde o retículo aparecer antes de posicionar.', 'busy');
    return false;
  }
  const placementSession = arSession;
  const placementHit = arLastHit;
  const placementReferenceSpace = arReferenceSpace;
  const pose = placementHit.getPose(placementReferenceSpace);
  if (!pose) { emitARStatus('no-surface', 'O ponto detectado deixou de estar disponível. Mova o aparelho e tente novamente.', 'busy'); return false; }
  stopMotion(true);
  manager?.run('Posicionar célula no ambiente real', () => {
    applyARPose(pose.transform.matrix);
    arPlacementRoot.visible = true;
    arPlaced = true;
  });
  arReticle.visible = false;
  emitARStatus('placed-pending-anchor', 'Célula posicionada no ponto confirmado pelo hit-test. Finalizando a ancoragem espacial.', 'active');
  try {
    if (typeof placementHit.createAnchor === 'function') {
      const createdAnchor = await placementHit.createAnchor();
      if (arSession !== placementSession || !arPlaced) { try { createdAnchor?.delete?.(); } catch {} return false; }
      arAnchor = createdAnchor;
      emitARStatus('placed-anchor', 'Célula posicionada com âncora espacial. Use toque para selecionar e os controles para girar ou redimensionar.', 'active');
    } else {
      arAnchor = null;
      emitARStatus('placed-reference', 'Célula posicionada pelo hit-test no espaço WebXR; este aparelho não expôs Anchors API. A estabilidade será confirmada no teste físico.', 'active');
    }
  } catch {
    arAnchor = null;
    emitARStatus('placed-reference', 'Célula posicionada pelo hit-test. A criação de âncora não está disponível; o posicionamento usa o espaço de referência WebXR.', 'active');
  }
  return true;
}

function handleXRSelect(event) {
  const frame = event.frame;
  if (!arPlaced) { void placeAtCurrentHit(); return; }
  const inputSpace = event.inputSource?.targetRaySpace;
  if (!frame || !inputSpace || !arReferenceSpace) return;
  const pose = frame.getPose(inputSpace, arReferenceSpace);
  if (!pose) return;
  const transform = new THREE.Matrix4().fromArray(pose.transform.matrix);
  const origin = new THREE.Vector3().setFromMatrixPosition(transform);
  const orientation = new THREE.Quaternion().setFromRotationMatrix(transform);
  const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(orientation).normalize();
  if (!selectStructureAtRay(origin, direction)) emitARStatus('select-empty', 'Toque apontando para uma parte visível da célula; nenhuma estrutura foi atingida.', 'ready');
}

async function beginAR(session) {
  if (!renderer || !cellRoot || !session) throw new Error('O modelo ou o renderizador ainda não está pronto.');
  if (arSession) throw new Error('Uma sessão AR já está ativa.');
  stopMotion(true);
  arCameraBeforeSession = { position: camera.position.clone(), target: controls.target.clone() };
  arSession = session; arPlaced = false; arLastHit = null; arAnchor = null; arPoseMatrix = null;
  arUserRotation = { x: 0, y: 0 }; arReticle.visible = false; arPlacementRoot.visible = false;
  controls.enabled = false; renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local');
  session.addEventListener('select', handleXRSelect);
  session.addEventListener('end', finishARSession, { once: true });
  session.addEventListener('visibilitychange', () => {
    if (session.visibilityState === 'hidden') emitARStatus('tracking-hidden', 'A sessão AR está temporariamente oculta pelo sistema.', 'busy');
  });
  await renderer.xr.setSession(session);
  emitARStatus('session-active', 'Sessão AR e câmera do sistema ativas. Mova o aparelho lentamente para detectar uma superfície real.', 'busy');
  arViewerSpace = await session.requestReferenceSpace('viewer');
  arReferenceSpace = renderer.xr.getReferenceSpace() || await session.requestReferenceSpace('local');
  arHitTestSource = await session.requestHitTestSource({ space: arViewerSpace });
  return true;
}

function prepareReposition() {
  if (!arSession) return false;
  try { arAnchor?.delete?.(); } catch {}
  arAnchor = null; arLastHit = null; arPlaced = false; arPlacementRoot.visible = false;
  emitARStatus('reposition', 'Procure outro ponto: movimente o aparelho até o retículo indicar uma superfície e toque em posicionar.', 'busy');
  return true;
}

function finishARSession() {
  const endingSession = arSession;
  if (!endingSession) return;
  try { arHitTestSource?.cancel?.(); } catch {}
  try { arAnchor?.delete?.(); } catch {}
  try { endingSession.removeEventListener('select', handleXRSelect); } catch {}
  arHitTestSource = null; arAnchor = null; arLastHit = null; arViewerSpace = null; arReferenceSpace = null; arSession = null;
  arReticle.visible = false;
  const reset = () => {
    arPlacementRoot.position.set(0, 0, 0); arPlacementRoot.quaternion.identity(); arPlacementRoot.scale.setScalar(1); arPlacementRoot.visible = true;
    arPlaced = false; arPoseMatrix = null; arScaleMeters = AR_SCALE_LIMITS.initialMeters; arUserRotation = { x: 0, y: 0 };
    if (arCameraBeforeSession) { camera.position.copy(arCameraBeforeSession.position); controls.target.copy(arCameraBeforeSession.target); }
  };
  if (manager && cellRoot) manager.run('Encerrar AR e retornar ao laboratório 3D', reset); else reset();
  arCameraBeforeSession = null;
  controls.enabled = true; controls.update(); renderer.xr.enabled = false;
  emitARStatus('session-ended', 'Sessão AR encerrada; a câmera foi liberada pelo término da sessão do navegador.', 'ready');
}

async function endAR() {
  if (!arSession) return false;
  const session = arSession;
  try { await session.end(); } catch { finishARSession(); }
  return true;
}

function updateARScale(factor) {
  if (!arSession) return false;
  arScaleMeters = metersAfterFactor(arScaleMeters, factor);
  if (arPoseMatrix) applyARPose(arPoseMatrix);
  else arPlacementRoot.scale.setScalar(arScaleMeters / arModelLongestSide);
  emitARStatus('scale-changed', `Escala física didática ajustada para aproximadamente ${Math.round(arScaleMeters * 100)} cm no maior eixo.`, 'active');
  return true;
}

function rotateAR(axis, amount) {
  if (!arSession) return false;
  if (axis === 'y') arUserRotation.y += amount;
  else arUserRotation.x = THREE.MathUtils.clamp(arUserRotation.x + amount, -Math.PI / 3, Math.PI / 3);
  if (arPoseMatrix) applyARPose(arPoseMatrix);
  return true;
}

function showError(message) {
  loadingPanel.hidden = true;
  errorPanel.hidden = false;
  errorPanel.querySelector('[data-error-copy]').textContent = message;
  setStatus('Falha ao carregar o modelo', 'error');
}

function createRenderer() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x071321, 0);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = !reduceMotion;
    controls.dampingFactor = 0.065;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 18;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI - 0.04;
    controls.autoRotate = false;
    controls.autoRotateSpeed = 0.65;
    controls.addEventListener('start', () => { if (!restoringState) { stopMotion(true); manager?.begin('Ajustar perspectiva da câmera'); } });
    controls.addEventListener('end', () => { if (!restoringState) manager?.commit(); });
    controls.update();
    resizeRenderer();
    new ResizeObserver(resizeRenderer).observe(stage);
    renderer.setAnimationLoop((time, frame) => {
      if (!arSession) controls.update();
      else updateARFrame(frame);
      renderer.render(scene, camera);
    });
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      showError('O navegador interrompeu a renderização 3D. Recarregue o modelo ou tente novamente em outro navegador.');
    });
    canvas.addEventListener('webglcontextrestored', () => loadModel());
  } catch (error) {
    showError('Este navegador não conseguiu iniciar WebGL. Você ainda pode consultar as descrições no painel de estruturas.');
    throw error;
  }
}

function resizeRenderer() {
  if (!renderer) return;
  const width = Math.max(1, stage.clientWidth);
  const height = Math.max(1, stage.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  if (cellRoot && controls && !manager?.transaction) fitModelToViewport();
}

function fitModelToViewport() {
  if (!cellRoot || !controls || arSession) return;
  const bounds = new THREE.Box3().setFromObject(cellRoot);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(0.5, camera.aspect));
  const horizontalSpan = Math.hypot(size.x, size.z);
  const requiredDistance = Math.max(horizontalSpan / (2 * Math.tan(horizontalFov / 2)), size.y / (2 * Math.tan(verticalFov / 2))) * 1.14;
  const direction = camera.position.clone().sub(controls.target).normalize();
  controls.target.copy(center);
  camera.position.copy(center).addScaledVector(direction, requiredDistance);
  camera.near = Math.max(0.08, requiredDistance / 120);
  camera.far = Math.max(80, requiredDistance * 16);
  camera.updateProjectionMatrix();
  controls.minDistance = Math.max(2.1, requiredDistance * 0.42);
  controls.maxDistance = Math.max(18, requiredDistance * 2.3);
  controls.update();
  controls.saveState();
  initialCamera.position.copy(camera.position);
  initialCamera.target.copy(center);
}

function saveBaseMaterials(object) {
  const materials = Array.isArray(object.material) ? object.material : [object.material];
  object.userData.baseMaterials = materials.map((mat) => ({
    opacity: mat.opacity,
    transparent: mat.transparent,
    depthWrite: mat.depthWrite,
    color: mat.color?.getHex() ?? null,
    emissive: mat.emissive?.getHex() ?? null,
    emissiveIntensity: mat.emissiveIntensity ?? 0,
  }));
}

function getExplosionOffset(id) {
  const offsets = {
    cell_capsule: [0, 0.86, 0], cell_wall: [0, 0.51, 0], plasma_membrane: [0, 0.17, 0], cytoplasm: [0, -0.12, 0],
    nucleoid: [0, 0.2, 0], chromosomal_dna: [0, 0.2, 0], ribosomes: [0, -0.12, 0], plasmids: [0, -0.12, 0],
    flagellum: [0.45, 0, 0], fimbriae: [0, 0, 0.28], pili: [0, -0.22, 0.25],
  };
  return new THREE.Vector3(...(offsets[id] || [0, 0, 0]));
}

function groupMeshes(group, callback) {
  group?.traverse((object) => {
    if (!object.isMesh || !object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material, index) => callback(material, object.userData.baseMaterials?.[index], index, object));
  });
}

function isContextRelated(id) {
  const relations = {
    cell_capsule: ['cell_wall'], cell_wall: ['cell_capsule', 'plasma_membrane'],
    plasma_membrane: ['cell_wall', 'cytoplasm'], cytoplasm: ['plasma_membrane', 'nucleoid', 'chromosomal_dna', 'ribosomes', 'plasmids'],
    nucleoid: ['cytoplasm', 'chromosomal_dna'], chromosomal_dna: ['nucleoid', 'cytoplasm'],
    ribosomes: ['cytoplasm'], plasmids: ['cytoplasm'], flagellum: ['cell_wall', 'plasma_membrane'],
    fimbriae: ['cell_wall'], pili: ['cell_wall'],
  };
  return (relations[selectedId] || []).includes(id);
}

function applyMaterialState(id) {
  const dimOthers = isolationMode === 'context' && selectedId && id !== selectedId && !isContextRelated(id);
  const muted = Boolean(dimOthers);
  const effectiveOpacity = (structureOpacity[id] ?? 1) * (muted ? 0.16 : 1);
  const highlighted = id === selectedId;
  const relatedHighlight = highlightContextEnabled && !highlighted && selectedId && isContextRelated(id);
  groupMeshes(structureGroups[id], (material, base) => {
    if (!base) return;
    if (material.color && base.color !== null) {
      material.color.setHex(base.color);
      if (highlighted) material.color.lerp(new THREE.Color(0x21d6a2), 0.28);
      else if (relatedHighlight) material.color.lerp(new THREE.Color(0x438bff), 0.12);
    }
    if (material.emissive) {
      material.emissive.setHex(highlighted ? 0x21d6a2 : relatedHighlight ? 0x438bff : (base.emissive ?? 0));
      material.emissiveIntensity = highlighted ? Math.max(0.32, base.emissiveIntensity) : relatedHighlight ? Math.max(0.12, base.emissiveIntensity) : base.emissiveIntensity;
    }
    material.opacity = Math.max(0.035, base.opacity * effectiveOpacity);
    material.transparent = material.opacity < 0.99 || base.transparent;
    material.depthWrite = material.opacity > 0.97 ? base.depthWrite : false;
    material.needsUpdate = true;
  });
}

function refreshMaterials() {
  Object.keys(structureGroups).forEach(applyMaterialState);
}

function captureState() {
  const structures = {};
  Object.entries(structureGroups).forEach(([id, group]) => {
    const materials = [];
    group.traverse((object) => {
      if (!object.isMesh || !object.material) return;
      const list = Array.isArray(object.material) ? object.material : [object.material];
      materials.push(list.map((mat) => ({
        opacity: mat.opacity, transparent: mat.transparent, depthWrite: mat.depthWrite,
        color: mat.color?.getHex() ?? null, emissive: mat.emissive?.getHex() ?? null,
        emissiveIntensity: mat.emissiveIntensity ?? 0,
      })));
    });
    structures[id] = {
      visible: group.visible, position: group.position.toArray(), rotation: group.rotation.toArray(), scale: group.scale.toArray(), materials,
    };
  });
  return {
    structures, selectedId, explosionAmount, isolationMode, highlightContextEnabled, idsVisible,
    arTransform: { position: arPlacementRoot.position.toArray(), quaternion: arPlacementRoot.quaternion.toArray(), scale: arPlacementRoot.scale.toArray(), visible: arPlacementRoot.visible, placed: arPlaced, scaleMeters: arScaleMeters, rotation: { ...arUserRotation } },
    isolationVisibility: isolationVisibility ? { ...isolationVisibility } : null,
    structureOpacity: { ...structureOpacity }, manualExplosion: { ...manualExplosion },
    cameraPosition: camera.position.toArray(), cameraTarget: controls?.target.toArray() || [0, 0, 0],
    autoRotate: Boolean(controls?.autoRotate),
  };
}

function restoreState(state) {
  if (!state || !cellRoot) return;
  restoringState = true;
  stopMotion(false);
  Object.entries(state.structures || {}).forEach(([id, saved]) => {
    const group = structureGroups[id];
    if (!group) return;
    group.visible = saved.visible;
    group.position.fromArray(saved.position);
    group.rotation.fromArray(saved.rotation);
    group.scale.fromArray(saved.scale);
    let meshIndex = 0;
    group.traverse((object) => {
      if (!object.isMesh || !object.material) return;
      const savedMaterials = saved.materials?.[meshIndex++];
      if (!savedMaterials) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material, index) => {
        const value = savedMaterials[index];
        if (!value) return;
        material.opacity = value.opacity;
        material.transparent = value.transparent;
        material.depthWrite = value.depthWrite;
        if (material.color && value.color !== null) material.color.setHex(value.color);
        if (material.emissive && value.emissive !== null) material.emissive.setHex(value.emissive);
        if ('emissiveIntensity' in material) material.emissiveIntensity = value.emissiveIntensity;
        material.needsUpdate = true;
      });
    });
  });
  selectedId = state.selectedId || null;
  if (state.arTransform) {
    if (arSession && !state.arTransform.placed && arAnchor) { try { arAnchor.delete?.(); } catch {} arAnchor = null; }
    arPlacementRoot.position.fromArray(state.arTransform.position); arPlacementRoot.quaternion.fromArray(state.arTransform.quaternion); arPlacementRoot.scale.fromArray(state.arTransform.scale); arPlacementRoot.visible = state.arTransform.visible;
    arPlaced = Boolean(state.arTransform.placed); arScaleMeters = state.arTransform.scaleMeters || AR_SCALE_LIMITS.initialMeters; arUserRotation = { ...(state.arTransform.rotation || { x: 0, y: 0 }) };
  }
  explosionAmount = state.explosionAmount || 0;
  isolationMode = state.isolationMode || null;
  highlightContextEnabled = Boolean(state.highlightContextEnabled);
  idsVisible = Boolean(state.idsVisible);
  isolationVisibility = state.isolationVisibility ? { ...state.isolationVisibility } : null;
  structureOpacity = { ...state.structureOpacity };
  manualExplosion = { ...state.manualExplosion };
  if (controls) {
    controls.autoRotate = Boolean(state.autoRotate);
    controls.target.fromArray(state.cameraTarget || [0, 0, 0]);
    camera.position.fromArray(state.cameraPosition || initialCamera.position.toArray());
    controls.update();
  }
  syncControls();
  refreshMaterials();
  if (selectedId) fillDetails(structureData.find((item) => item.id === selectedId));
  else detailPanel.innerHTML = '<div class="detail-kicker"><i class="detail-pulse" aria-hidden="true"></i> LEITURA CIENTÍFICA</div><h4>Selecione uma estrutura</h4><p>Use a lista ou selecione uma parte no modelo para consultar sua descrição e função.</p>';
  restoringState = false;
  setStatus('Ação desfeita ou refeita.', 'ready');
}

function initManager() {
  manager = new InteractionManager({
    capture: captureState,
    restore: restoreState,
    onChange: updateHistoryControls,
    maxHistory: 40,
  });
  updateHistoryControls(manager.getHistoryState());
}

function updateHistoryControls(history = manager?.getHistoryState()) {
  if (!history) return;
  const undo = document.querySelector('[data-undo]');
  const redo = document.querySelector('[data-redo]');
  if (undo) { undo.disabled = !history.canUndo; undo.setAttribute('aria-label', history.lastAction ? `Desfazer: ${history.lastAction}` : 'Desfazer última ação'); }
  if (redo) { redo.disabled = !history.canRedo; redo.setAttribute('aria-label', history.nextAction ? `Refazer: ${history.nextAction}` : 'Refazer ação'); }
  const recent = document.querySelector('[data-history-recent]');
  if (recent) recent.textContent = history.recent.length ? `Última ação: ${history.recent[0]}` : 'Nenhuma ação registrada nesta sessão.';
  const list = document.querySelector('[data-history-list]');
  if (list) {
    list.replaceChildren();
    history.recent.forEach((label) => {
      const item = document.createElement('li');
      item.textContent = label;
      list.append(item);
    });
  }
}

async function loadModel() {
  loadingPanel.hidden = false;
  errorPanel.hidden = true;
  setStatus('Carregando o modelo celular…', 'loading');
  try {
    const [gltf, content] = await Promise.all([
      new GLTFLoader().loadAsync(new URL('../models/prokaryotic-cell/cell.glb', import.meta.url).href),
      fetch(new URL('./prokaryotic-cell.json', import.meta.url)).then((response) => {
        if (!response.ok) throw new Error('Não foi possível abrir o conteúdo científico do modelo.');
        return response.json();
      }),
    ]);
    if (cellRoot) { arPlacementRoot.remove(cellRoot); }
    cellRoot = gltf.scene;
    cellRoot.name = 'bioverso_prokaryotic_cell';
    arPlacementRoot.add(cellRoot);
    arPlacementRoot.position.set(0, 0, 0); arPlacementRoot.quaternion.identity(); arPlacementRoot.scale.setScalar(1); arPlacementRoot.visible = true;
    structureData = content.structures;
    referenceData = content.references;
    structureGroups = {};
    structureOpacity = {};
    manualExplosion = {};
    structureData.forEach((item) => {
      const group = cellRoot.getObjectByName(item.id);
      if (!group) return;
      structureGroups[item.id] = group;
      group.userData.bioversoId = item.id;
      group.userData.displayName = item.name;
      group.userData.defaultPosition = group.position.clone();
      group.userData.defaultRotation = group.rotation.clone();
      group.userData.defaultScale = group.scale.clone();
      group.userData.explosionOffset = getExplosionOffset(item.id);
      group.traverse((object) => { if (object.isMesh || object.isPoints) saveBaseMaterials(object); });
      structureOpacity[item.id] = 1;
      manualExplosion[item.id] = 0;
    });
    if (Object.keys(structureGroups).length !== structureData.length) throw new Error('O GLB não contém todos os IDs de estrutura descritos no catálogo científico.');
    const modelBounds = new THREE.Box3().setFromObject(cellRoot);
    const modelDimensions = modelBounds.getSize(new THREE.Vector3());
    arModelLongestSide = Math.max(modelDimensions.x, modelDimensions.y, modelDimensions.z);
    if (!Number.isFinite(arModelLongestSide) || arModelLongestSide <= 0) throw new Error('Não foi possível calcular a dimensão espacial do modelo GLB.');
    fitModelToViewport();
    renderStructureList();
    renderViewOptions();
    initManager();
    syncControls();
    loadingPanel.hidden = true;
    setStatus('Modelo 3D carregado · arraste para girar; use a roda ou os botões para aproximar.', 'ready');
    if (structureGroups.nucleoid) selectStructure('nucleoid', false);
    window.dispatchEvent(new CustomEvent('bioverso:model-ready'));
    if (new URLSearchParams(window.location.search).get('bioverso-test') === '1') runFunctionalSelfTest();
  } catch (error) {
    console.error('BIOVERSO model load error:', error);
    showError('Não foi possível carregar o modelo local. Verifique se o pacote foi extraído por completo e tente novamente.');
  }
}

function renderStructureList() {
  structureList.replaceChildren();
  structureData.forEach((item, index) => {
    const row = document.createElement('div');
    row.className = 'structure-entry';
    row.setAttribute('role', 'listitem');
    const select = document.createElement('button');
    select.type = 'button';
    select.className = 'structure-row';
    select.dataset.selectStructure = item.id;
    select.setAttribute('aria-pressed', 'false');
    const isVariable = /variável|específico|específica|quando presente|determinados/i.test(item.presence);
    select.setAttribute('aria-label', `Selecionar ${item.name}${isVariable ? ', traço variável ou contextual' : ''}`);
    const number = document.createElement('span'); number.className = 'structure-index'; number.textContent = String(index + 1).padStart(2, '0');
    const label = document.createElement('span'); label.className = 'structure-name'; label.append(document.createTextNode(item.name));
    const sub = document.createElement('small'); sub.textContent = isVariable ? 'TRAÇO VARIÁVEL / CONTEXTUAL' : item.technicalName.toUpperCase(); label.append(sub);
    const arrow = document.createElement('span'); arrow.className = 'structure-row-arrow'; arrow.setAttribute('aria-hidden', 'true'); arrow.textContent = '›';
    select.append(number, label, arrow);
    select.addEventListener('click', () => selectStructure(item.id));
    const visibility = document.createElement('button');
    visibility.type = 'button'; visibility.className = 'structure-visibility'; visibility.dataset.visibility = item.id;
    visibility.setAttribute('aria-pressed', 'true'); visibility.setAttribute('aria-label', `Ocultar ${item.name}`);
    visibility.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>';
    visibility.addEventListener('click', () => dispatch('TOGGLE_VISIBILITY', { structureId: item.id }));
    row.append(select, visibility);
    structureList.append(row);
  });
}

function fillDetails(item) {
  detailPanel.replaceChildren();
  const kicker = document.createElement('div'); kicker.className = 'detail-kicker'; kicker.innerHTML = '<i class="detail-pulse" aria-hidden="true"></i> LEITURA CIENTÍFICA';
  const title = document.createElement('h4'); title.textContent = item.name;
  const badge = document.createElement('span');
  const variable = /variável|específico|específica|quando presente|determinados/i.test(item.presence);
  badge.className = variable ? 'detail-variable' : 'detail-core'; badge.textContent = variable ? 'VARIÁVEL / CONTEXTUAL' : 'NO PERFIL';
  const description = document.createElement('p'); description.textContent = item.description;
  const functionBlock = document.createElement('p'); functionBlock.className = 'detail-function';
  const functionStrong = document.createElement('strong'); functionStrong.textContent = 'Função: ';
  functionBlock.append(functionStrong, document.createTextNode(item.function));
  const location = document.createElement('p'); location.className = 'detail-location';
  const locationStrong = document.createElement('strong'); locationStrong.textContent = 'Localização: ';
  location.append(locationStrong, document.createTextNode(item.location));
  const curiosity = document.createElement('details'); curiosity.className = 'detail-curiosity';
  const summary = document.createElement('summary'); summary.textContent = 'Curiosidade científica';
  const curiosityText = document.createElement('p'); curiosityText.textContent = item.curiosity;
  curiosity.append(summary, curiosityText);
  const idLine = document.createElement('p'); idLine.className = 'detail-id'; idLine.dataset.structureIdLine = 'true'; idLine.hidden = !idsVisible;
  idLine.append(document.createTextNode('ID estável: '));
  const idCode = document.createElement('code'); idCode.textContent = item.id; idLine.append(idCode);
  const sources = document.createElement('div'); sources.className = 'detail-sources'; sources.textContent = 'Referências: ';
  (item.sources || []).forEach((refId, index) => {
    const ref = referenceData.find((entry) => entry.id === refId); if (!ref) return;
    if (index) sources.append(document.createTextNode(' · '));
    const link = document.createElement('a'); link.href = ref.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    link.textContent = ref.title.includes('Genetics') ? 'Genética' : ref.title.includes('Glycobiology') ? 'Peptidoglicano' : 'Estrutura';
    sources.append(link);
  });
  detailPanel.append(kicker, title, badge, idLine, description, functionBlock, location, curiosity, sources);
}

function selectStructure(id, record = true) {
  const item = structureData.find((entry) => entry.id === id);
  const group = structureGroups[id];
  if (!item || !group || !group.visible) return false;
  cancelGuidedSequence();
  stopMotion(true);
  const update = () => {
    selectedId = id;
    refreshMaterials();
    structureList.querySelectorAll('[data-select-structure]').forEach((button) => {
      const active = button.dataset.selectStructure === id;
      button.classList.toggle('structure-row-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    fillDetails(item);
    syncControls();
    setStatus(`${item.name} selecionado no modelo.`, 'ready');
  };
  if (record && manager) manager.run(`Selecionar ${item.name}`, update); else update();
  return true;
}

function setVisibility(id, visible) {
  const group = structureGroups[id]; if (!group) return false;
  if (isolationMode && isolationVisibility && id !== selectedId) {
    isolationVisibility[id] = visible;
    group.visible = isolationMode === 'full' ? false : visible;
  } else {
    group.visible = visible;
  }
  if (selectedId === id && !visible) {
    if (isolationMode && isolationVisibility) {
      Object.entries(isolationVisibility).forEach(([otherId, wasVisible]) => { if (structureGroups[otherId] && otherId !== id) structureGroups[otherId].visible = wasVisible; });
      isolationMode = null; isolationVisibility = null;
    }
    selectedId = null;
  }
  refreshMaterials();
  if (selectedId) fillDetails(structureData.find((item) => item.id === selectedId));
  else detailPanel.innerHTML = '<div class="detail-kicker"><i class="detail-pulse" aria-hidden="true"></i> LEITURA CIENTÍFICA</div><h4>Selecione uma estrutura</h4><p>Use a lista ou selecione uma parte no modelo para consultar sua descrição e função.</p>';
  syncControls();
  setStatus(`${structureData.find((item) => item.id === id)?.name || id}: ${visible ? 'visível' : 'ocultada'}. Ocultar é apenas um recurso de visualização.`, 'ready');
  return true;
}

function visibilityAction(id, visible) {
  stopMotion(true);
  if (!structureGroups[id]) return false;
  manager?.run(`${visible ? 'Exibir' : 'Ocultar'} ${structureData.find((item) => item.id === id)?.name || id}`, () => setVisibility(id, visible));
  return true;
}

function syncControls() {
  structureData.forEach((item) => {
    const group = structureGroups[item.id];
    const button = structureList?.querySelector(`[data-visibility="${CSS.escape(item.id)}"]`);
    if (button && group) {
      button.setAttribute('aria-pressed', String(group.visible));
      button.setAttribute('aria-label', `${group.visible ? 'Ocultar' : 'Exibir'} ${item.name}`);
      button.classList.toggle('is-hidden', !group.visible);
    }
    const row = structureList?.querySelector(`[data-select-structure="${CSS.escape(item.id)}"]`);
    if (row) {
      const active = item.id === selectedId;
      row.classList.toggle('structure-row-active', active);
      row.setAttribute('aria-pressed', String(active));
    }
  });
  const toggle = document.querySelector('[data-toggle-selected]');
  const opacity = document.querySelector('[data-transparency]');
  const selectedExplode = document.querySelector('[data-selected-explode]');
  document.querySelectorAll('[data-isolate], [data-isolate-advanced]').forEach((button) => { button.disabled = !selectedId; button.textContent = isolationMode ? 'Mostrar todas' : 'Isolar estrutura'; });
  const focusButton = document.querySelector('[data-focus-selected]');
  if (focusButton) focusButton.disabled = !selectedId;
  const contextButton = document.querySelector('[data-highlight-context]');
  if (contextButton) { contextButton.disabled = !selectedId; contextButton.textContent = highlightContextEnabled ? 'Desativar destaque contextual' : 'Destaque contextual'; contextButton.setAttribute('aria-pressed', String(highlightContextEnabled)); }
  const idsButton = document.querySelector('[data-toggle-ids]');
  if (idsButton) idsButton.textContent = idsVisible ? 'Ocultar identificadores estáveis' : 'Mostrar identificadores estáveis';
  if (toggle) {
    toggle.disabled = !selectedId;
    toggle.textContent = selectedId && structureGroups[selectedId]?.visible ? 'Ocultar estrutura' : 'Exibir estrutura';
  }
  if (opacity) {
    opacity.disabled = !selectedId;
    if (selectedId) opacity.value = String(Math.round((structureOpacity[selectedId] ?? 1) * 100));
  }
  if (selectedExplode) {
    selectedExplode.disabled = !selectedId;
    selectedExplode.value = String(Math.round((manualExplosion[selectedId] || 0) * 100));
  }
  const opacityLabel = document.querySelector('[data-transparency-value]');
  if (opacityLabel) opacityLabel.textContent = `${100 - Math.round((structureOpacity[selectedId] ?? 1) * 100)}% transparente`;
  const explodeOutput = document.querySelector('[data-selected-explode-value]');
  if (explodeOutput) explodeOutput.textContent = `${Math.round((manualExplosion[selectedId] || 0) * 100)}%`;
  const globalRange = document.querySelector('[data-explosion]');
  const globalOutput = document.querySelector('[data-explosion-value]');
  if (globalRange) globalRange.value = String(Math.round(explosionAmount * 100));
  if (globalOutput) globalOutput.textContent = `${Math.round(explosionAmount * 100)}%`;
  const explodeButton = document.querySelector('[data-explosion-toggle]');
  const anySeparated = explosionAmount > 0.01 || Object.values(manualExplosion).some((value) => value > 0.01);
  if (explodeButton) explodeButton.textContent = anySeparated ? 'Reunir estruturas' : 'Separar estruturas';
  const isolationSelect = document.querySelector('[data-isolation-mode]');
  if (isolationSelect) isolationSelect.value = isolationMode || 'full';
  const rotateButton = document.querySelector('[data-auto-rotate]');
  if (rotateButton) {
    rotateButton.setAttribute('aria-pressed', String(Boolean(controls?.autoRotate)));
    rotateButton.classList.toggle('is-active', Boolean(controls?.autoRotate));
  }
}

function updateStructurePosition(id) {
  const group = structureGroups[id]; if (!group) return;
  const global = group.userData.defaultPosition.clone().addScaledVector(group.userData.explosionOffset, explosionAmount);
  const manual = Number(manualExplosion[id] || 0);
  const offset = group.userData.explosionOffset.clone();
  if (offset.lengthSq() < 0.001) offset.copy(group.userData.defaultPosition).normalize();
  if (offset.lengthSq() < 0.001) offset.set(0, 1, 0);
  group.position.copy(global.addScaledVector(offset.normalize(), manual * 0.85));
}

function stopMotion(commit = true) {
  if (!activeMotion) return;
  cancelAnimationFrame(activeMotion.frame);
  if (commit) activeMotion.finalize?.();
  activeMotion = null;
  if (manager?.transaction) commit ? manager.commit() : manager.cancel();
}

function animatePositionTargets(targets, label, { duration = 360, commit = true, begin = true } = {}) {
  if (activeMotion) {
    cancelAnimationFrame(activeMotion.frame);
    activeMotion = null;
  }
  if (begin && manager) manager.begin(label);
  const entries = targets.map(({ id, position }) => ({
    id, group: structureGroups[id], start: structureGroups[id].position.clone(), end: position.clone(),
  })).filter((item) => item.group);
  const apply = (t) => entries.forEach(({ group, start, end }) => group.position.lerpVectors(start, end, t));
  if (reduceMotion || duration <= 0) {
    apply(1);
    if (commit) manager?.commit();
    return;
  }
  const startTime = performance.now();
  const motion = { kind: 'structures', frame: 0, finalize: () => apply(1) };
  activeMotion = motion;
  const tick = (now) => {
    if (activeMotion !== motion) return;
    const t = Math.min(1, (now - startTime) / duration);
    const eased = 1 - (1 - t) ** 3;
    apply(eased);
    if (t < 1) motion.frame = requestAnimationFrame(tick);
    else {
      activeMotion = null;
      if (commit) manager?.commit();
    }
  };
  motion.frame = requestAnimationFrame(tick);
}

function setExplosion(value, { animated = true, commit = true, begin = true } = {}) {
  const amount = Math.max(0, Math.min(1, Number(value) / 100));
  if (begin) { cancelGuidedSequence(); stopMotion(true); }
  if (begin && manager) manager.begin(amount > 0 ? 'Desmontagem didática' : 'Reunir estruturas');
  const targets = Object.entries(structureGroups).map(([id, group]) => ({
    id, position: group.userData.defaultPosition.clone().addScaledVector(group.userData.explosionOffset, amount)
      .addScaledVector(group.userData.explosionOffset.clone().normalize(), (manualExplosion[id] || 0) * 0.85),
  }));
  explosionAmount = amount;
  syncControls();
  animatePositionTargets(targets, amount > 0 ? 'Desmontagem didática' : 'Reunir estruturas', { duration: animated ? 400 : 0, commit, begin: false });
  setStatus(amount > 0 ? 'Estruturas separadas para exploração didática; isso não representa um processo celular natural.' : 'Estruturas reunidas.', 'ready');
}

function setManualExplosion(id, value, { animated = true, commit = false, begin = false } = {}) {
  if (!id || !structureGroups[id]) return;
  if (begin) cancelGuidedSequence();
  manualExplosion[id] = Math.max(0, Math.min(1, Number(value) / 100));
  const group = structureGroups[id];
  const position = group.userData.defaultPosition.clone().addScaledVector(group.userData.explosionOffset, explosionAmount);
  const offset = group.userData.explosionOffset.clone();
  if (offset.lengthSq() < 0.001) offset.copy(group.userData.defaultPosition).normalize();
  if (offset.lengthSq() < 0.001) offset.set(0, 1, 0);
  position.addScaledVector(offset.normalize(), manualExplosion[id] * 0.85);
  syncControls();
  animatePositionTargets([{ id, position }], `Separar ${structureData.find((item) => item.id === id)?.name || id}`, { duration: animated ? 220 : 0, commit, begin });
}

function applyIsolation(mode) {
  cancelGuidedSequence();
  stopMotion(true);
  if (!selectedId) return;
  manager?.run(mode === 'context' ? `Isolar ${structureData.find((item) => item.id === selectedId)?.name} com contexto` : `Isolar ${structureData.find((item) => item.id === selectedId)?.name}`, () => {
    if (isolationMode === mode) {
      Object.entries(isolationVisibility || {}).forEach(([id, visible]) => { if (structureGroups[id]) structureGroups[id].visible = visible; });
      isolationMode = null; isolationVisibility = null;
    } else {
      if (!isolationVisibility) isolationVisibility = Object.fromEntries(Object.entries(structureGroups).map(([id, group]) => [id, group.visible]));
      isolationMode = mode;
      Object.entries(structureGroups).forEach(([id, group]) => { group.visible = mode === 'full' ? id === selectedId : Boolean(isolationVisibility[id]); });
    }
    refreshMaterials(); syncControls();
    setStatus(isolationMode ? `Isolamento ${isolationMode === 'context' ? 'contextual' : 'completo'} ativo. A estrutura mantém sua referência espacial.` : 'Visualização anterior restaurada.', 'ready');
  });
}

function contextFor(id) {
  const relations = {
    cell_capsule: ['cell_wall'], cell_wall: ['cell_capsule', 'plasma_membrane'],
    plasma_membrane: ['cell_wall', 'cytoplasm'], cytoplasm: ['plasma_membrane', 'nucleoid', 'chromosomal_dna', 'ribosomes', 'plasmids'],
    nucleoid: ['cytoplasm', 'chromosomal_dna'], chromosomal_dna: ['nucleoid', 'cytoplasm'],
    ribosomes: ['cytoplasm'], plasmids: ['cytoplasm'], flagellum: ['cell_wall', 'plasma_membrane'],
    fimbriae: ['cell_wall'], pili: ['cell_wall'],
  };
  return relations[id] || [];
}

function focusStructure() {
  cancelGuidedSequence();
  if (!selectedId) return;
  if (arSession) { manager?.run(`Aproximar modelo AR para examinar ${structureData.find((item) => item.id === selectedId)?.name}`, () => updateARScale(1.2)); emitARStatus('focus-ar', `Estrutura selecionada: ${structureData.find((item) => item.id === selectedId)?.name}. Aproximei o modelo inteiro; aproxime fisicamente o aparelho para examinar detalhes.`, 'active'); return; }
  const group = structureGroups[selectedId]; if (!group) return;
  stopMotion(true);
  const bounds = new THREE.Box3().setFromObject(group);
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const fit = Math.max(size.x, size.y, size.z, 0.35) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.7;
  const distance = Math.max(controls.minDistance, Math.min(controls.maxDistance, fit));
  const direction = camera.position.clone().sub(controls.target).normalize();
  animateCameraTo(center.clone().addScaledVector(direction, distance), center, `Focar em ${structureData.find((item) => item.id === selectedId)?.name}`);
}

function animateCameraTo(position, target, label) {
  stopMotion(true);
  manager?.begin(label);
  const startPosition = camera.position.clone();
  const startTarget = controls.target.clone();
  const duration = reduceMotion ? 0 : 360;
  const apply = (t) => {
    camera.position.lerpVectors(startPosition, position, t);
    controls.target.lerpVectors(startTarget, target, t);
    controls.update();
  };
  if (!duration) { apply(1); manager?.commit(); return; }
  const started = performance.now();
  const motion = { kind: 'camera', frame: 0, finalize: () => apply(1) };
  activeMotion = motion;
  const tick = (now) => {
    if (activeMotion !== motion) return;
    const t = Math.min(1, (now - started) / duration);
    apply(1 - (1 - t) ** 3);
    if (t < 1) motion.frame = requestAnimationFrame(tick);
    else { activeMotion = null; manager?.commit(); }
  };
  motion.frame = requestAnimationFrame(tick);
}

function cameraPreset(view) {
  cancelGuidedSequence();
  if (arSession) {
    const rotations = { front: [0, 0], back: [0, Math.PI], side: [0, Math.PI / 2], top: [-Math.PI / 2, 0], bottom: [Math.PI / 2, 0], general: [0, 0] };
    const [x, y] = rotations[view] || [0, 0]; arUserRotation = { x, y }; if (arPoseMatrix) applyARPose(arPoseMatrix);
    emitARStatus('ar-view', `Perspectiva ${view} aplicada por rotação do modelo posicionado.`, 'active'); return;
  }
  const distance = controls.getDistance();
  const positions = {
    general: initialCamera.position.clone(),
    front: new THREE.Vector3(0, 0, distance), back: new THREE.Vector3(0, 0, -distance), side: new THREE.Vector3(distance, 0, 0),
    top: new THREE.Vector3(0, distance, 0.001), bottom: new THREE.Vector3(0, -distance, 0.001),
  };
  if (view === 'internal') {
    manager?.run('Visão interna didática', () => {
      if (!isolationVisibility) isolationVisibility = Object.fromEntries(Object.entries(structureGroups).map(([id, group]) => [id, group.visible]));
      isolationMode = 'context';
      ['cell_capsule', 'cell_wall', 'plasma_membrane'].forEach((id) => { if (structureGroups[id]) structureGroups[id].visible = false; });
      ['cytoplasm', 'nucleoid', 'chromosomal_dna', 'ribosomes', 'plasmids'].forEach((id) => { if (structureGroups[id]) structureGroups[id].visible = true; });
      explosionAmount = Math.max(explosionAmount, 0.28);
      Object.keys(structureGroups).forEach(updateStructurePosition);
      refreshMaterials(); syncControls();
    });
    const target = structureGroups.cytoplasm ? new THREE.Box3().setFromObject(structureGroups.cytoplasm).getCenter(new THREE.Vector3()) : new THREE.Vector3();
    const pos = target.clone().add(new THREE.Vector3(0.25, 1.5, Math.max(4.5, distance * 0.74)));
    animateCameraTo(pos, target, 'Visão interna didática');
    setStatus('Visão interna didática: camadas externas temporariamente ocultas para observar componentes internos.', 'ready');
    return;
  }
  const position = positions[view]; if (!position) return;
  const target = new THREE.Vector3(0, 0, 0);
  const direction = position.clone().normalize();
  position.copy(target).addScaledVector(direction, Math.max(controls.minDistance * 1.1, distance));
  animateCameraTo(position, target, `Visão ${view === 'general' ? 'geral' : view}`);
  setStatus(`Perspectiva ${view === 'general' ? 'geral' : view} selecionada.`, 'ready');
}

function cancelGuidedSequence() {
  guidedSequenceToken++;
  const button = document.querySelector('[data-explode-sequence]');
  if (button?.dataset.running === 'true') { button.dataset.running = 'false'; button.textContent = 'Reproduzir sequência'; }
}

function reassembleAll() {
  cancelGuidedSequence();
  stopMotion(true);
  manager?.begin('Reunir estruturas');
  explosionAmount = 0;
  manualExplosion = Object.fromEntries(Object.keys(structureGroups).map((id) => [id, 0]));
  syncControls();
  const targets = Object.entries(structureGroups).map(([id, group]) => ({ id, position: group.userData.defaultPosition.clone() }));
  animatePositionTargets(targets, 'Reunir estruturas', { duration: 400, begin: false, commit: true });
  setStatus('Reorganizando todas as estruturas para suas posições originais.', 'ready');
}

function restoreAll() {
  cancelGuidedSequence();
  stopMotion(true);
  manager?.begin('Restaurar tudo');
  const starts = Object.entries(structureGroups).map(([id, group]) => ({ id, group, position: group.position.clone(), rotation: group.rotation.clone(), scale: group.scale.clone() }));
  const cameraStart = camera.position.clone();
  const targetStart = controls.target.clone();
  const apply = (t) => {
    starts.forEach(({ group, position, rotation, scale }) => {
      group.position.lerpVectors(position, group.userData.defaultPosition, t);
      group.rotation.set(THREE.MathUtils.lerp(rotation.x, group.userData.defaultRotation.x, t), THREE.MathUtils.lerp(rotation.y, group.userData.defaultRotation.y, t), THREE.MathUtils.lerp(rotation.z, group.userData.defaultRotation.z, t));
      group.scale.lerpVectors(scale, group.userData.defaultScale, t);
    });
    if (!arSession) {
      camera.position.lerpVectors(cameraStart, initialCamera.position, t);
      controls.target.lerpVectors(targetStart, initialCamera.target, t);
      controls.update();
    }
  };
  Object.values(structureGroups).forEach((group) => { group.visible = true; });
  structureOpacity = Object.fromEntries(Object.keys(structureGroups).map((id) => [id, 1]));
  manualExplosion = Object.fromEntries(Object.keys(structureGroups).map((id) => [id, 0]));
  highlightContextEnabled = false; idsVisible = false; explosionAmount = 0;
  isolationMode = null; isolationVisibility = null; selectedId = null; controls.autoRotate = false;
  refreshMaterials(); syncControls();
  structureList.querySelectorAll('[data-select-structure]').forEach((button) => { button.classList.remove('structure-row-active'); button.setAttribute('aria-pressed', 'false'); });
  detailPanel.innerHTML = '<div class="detail-kicker"><i class="detail-pulse" aria-hidden="true"></i> LEITURA CIENTÍFICA</div><h4>Selecione uma estrutura</h4><p>Use a lista ou selecione uma parte no modelo para consultar sua descrição e função.</p>';
  const finish = () => { apply(1); activeMotion = null; manager?.commit(); setStatus('Modelo restaurado: estruturas, posições, transparência, seleção e câmera voltaram ao estado inicial.', 'ready'); };
  if (reduceMotion) { finish(); return; }
  const started = performance.now();
  const motion = { kind: 'restore', frame: 0, finalize: () => apply(1) };
  activeMotion = motion;
  const tick = (now) => {
    if (activeMotion !== motion) return;
    const t = Math.min(1, (now - started) / 420);
    apply(1 - (1 - t) ** 3);
    if (t < 1) motion.frame = requestAnimationFrame(tick);
    else finish();
  };
  motion.frame = requestAnimationFrame(tick);
}

function dispatch(type, payload = {}) {
  if (!manager || !cellRoot) return { ok: false, reason: 'not-ready' };
  cancelGuidedSequence();
  stopMotion(true);
  const id = payload.structureId || selectedId;
  const itemName = structureData.find((item) => item.id === id)?.name || id;
  const simple = (label, operation) => { manager.run(label, operation); return { ok: true }; };
  switch (type) {
    case 'SELECT_STRUCTURE': return selectStructure(payload.structureId) ? { ok: true } : { ok: false, reason: 'not-selectable' };
    case 'DESELECT': return simple('Remover seleção', () => { selectedId = null; refreshMaterials(); syncControls(); detailPanel.innerHTML = '<div class="detail-kicker"><i class="detail-pulse" aria-hidden="true"></i> LEITURA CIENTÍFICA</div><h4>Selecione uma estrutura</h4><p>Use a lista ou selecione uma parte no modelo para consultar sua descrição e função.</p>'; });
    case 'ROTATE_LEFT': case 'ROTATE_RIGHT': case 'ROTATE_UP': case 'ROTATE_DOWN': {
      const direction = type === 'ROTATE_LEFT' ? 'left' : type === 'ROTATE_RIGHT' ? 'right' : type === 'ROTATE_UP' ? 'up' : 'down';
      return simple(`Girar ${direction}`, () => {
        if (arSession) { rotateAR(direction === 'left' || direction === 'right' ? 'y' : 'x', (direction === 'right' || direction === 'down' ? -1 : 1) * (payload.intensity || 0.2)); return; }
        const axis = direction === 'left' || direction === 'right' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        const sign = direction === 'right' || direction === 'down' ? -1 : 1;
        const offset = camera.position.clone().sub(controls.target).applyAxisAngle(axis, sign * (payload.intensity || 0.18));
        camera.position.copy(controls.target).add(offset); controls.update();
      });
    }
    case 'ZOOM_IN': case 'ZOOM_OUT': {
      const factor = type === 'ZOOM_IN' ? 0.86 : 1.16;
      return simple(type === 'ZOOM_IN' ? (arSession ? 'Aumentar escala AR' : 'Aproximar câmera') : (arSession ? 'Diminuir escala AR' : 'Afastar câmera'), () => {
        if (arSession) { updateARScale(type === 'ZOOM_IN' ? 1.15 : 1 / 1.15); return; }
        const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
        offset.setLength(THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance));
        camera.position.copy(controls.target).add(offset); controls.update();
      });
    }
    case 'GESTURE_ROTATE': {
      if (!controls) return { ok: false, reason: 'not-ready' };
      if (arSession) { rotateAR('y', -(Number(payload.deltaX) || 0)); rotateAR('x', Number(payload.deltaY) || 0); return { ok: true }; }
      const dx = THREE.MathUtils.clamp(Number(payload.deltaX) || 0, -0.12, 0.12);
      const dy = THREE.MathUtils.clamp(Number(payload.deltaY) || 0, -0.12, 0.12);
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta -= dx;
      spherical.phi = THREE.MathUtils.clamp(spherical.phi + dy, controls.minPolarAngle + 0.03, controls.maxPolarAngle - 0.03);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
      controls.update();
      return { ok: true };
    }
    case 'GESTURE_ZOOM': {
      if (!controls) return { ok: false, reason: 'not-ready' };
      if (arSession) { updateARScale(Number(payload.factor) || 1); return { ok: true }; }
      const factor = THREE.MathUtils.clamp(Number(payload.factor) || 1, 0.92, 1.08);
      const offset = camera.position.clone().sub(controls.target).multiplyScalar(factor);
      offset.setLength(THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance));
      camera.position.copy(controls.target).add(offset); controls.update();
      return { ok: true };
    }
    case 'SELECT_AT_POSITION':
      return { ok: selectAtClientPosition(Number(payload.clientX), Number(payload.clientY)) };
    case 'AR_ROTATE_LEFT': return simple('Girar modelo AR à esquerda', () => rotateAR('y', 0.28));
    case 'AR_ROTATE_RIGHT': return simple('Girar modelo AR à direita', () => rotateAR('y', -0.28));
    case 'AR_ROTATE_UP': return simple('Inclinar modelo AR para cima', () => rotateAR('x', -0.18));
    case 'AR_ROTATE_DOWN': return simple('Inclinar modelo AR para baixo', () => rotateAR('x', 0.18));
    case 'AR_SCALE_UP': return simple('Aumentar escala física AR', () => updateARScale(1.15));
    case 'AR_SCALE_DOWN': return simple('Diminuir escala física AR', () => updateARScale(1 / 1.15));
    case 'AR_RESET_POSE': return simple('Restaurar escala e rotação AR', () => { arScaleMeters = AR_SCALE_LIMITS.initialMeters; arUserRotation = { x: 0, y: 0 }; if (arPoseMatrix) applyARPose(arPoseMatrix); });
    case 'FOCUS_STRUCTURE': focusStructure(); return { ok: Boolean(selectedId) };
    case 'HIGHLIGHT_STRUCTURE': return selectStructure(id) ? { ok: true } : { ok: false };
    case 'ISOLATE_STRUCTURE': if (!selectedId && id) selectStructure(id); applyIsolation(payload.mode || document.querySelector('[data-isolation-mode]')?.value || 'full'); return { ok: Boolean(selectedId) };
    case 'TOGGLE_VISIBILITY': if (!id || !structureGroups[id]) return { ok: false }; return visibilityAction(id, !structureGroups[id].visible) ? { ok: true } : { ok: false };
    case 'HIDE_STRUCTURE': return visibilityAction(id, false) ? { ok: true } : { ok: false };
    case 'SHOW_STRUCTURE': return visibilityAction(id, true) ? { ok: true } : { ok: false };
    case 'SET_TRANSPARENCY': if (!id) return { ok: false }; simple(`Ajustar transparência de ${itemName}`, () => { structureOpacity[id] = Math.max(0.1, Math.min(1, Number(payload.opacity))); applyMaterialState(id); syncControls(); }); return { ok: true };
    case 'EXPLODE_STRUCTURE': if (!id) return { ok: false }; manager.begin(`Separar ${itemName}`); setManualExplosion(id, payload.amount ?? 100, { animated: true, commit: true, begin: false }); return { ok: true };
    case 'EXPLODE_ALL': setExplosion(payload.amount ?? 100, { animated: true }); return { ok: true };
    case 'REASSEMBLE_ALL': reassembleAll(); return { ok: true };
    case 'REASSEMBLE_STRUCTURE': if (!id) return { ok: false }; manager.begin(`Reunir ${itemName}`); setManualExplosion(id, 0, { animated: true, commit: true, begin: false }); return { ok: true };
    case 'RESTORE_MODEL': restoreAll(); return { ok: true };
    case 'RESET_CAMERA': cameraPreset('general'); return { ok: true };
    case 'RESET_ZOOM': return simple('Voltar ao zoom original', () => {
      if (arSession) { arScaleMeters = AR_SCALE_LIMITS.initialMeters; if (arPoseMatrix) applyARPose(arPoseMatrix); return; }
      const direction = camera.position.clone().sub(controls.target).normalize();
      const initialDistance = initialCamera.position.distanceTo(initialCamera.target);
      const distance = THREE.MathUtils.clamp(initialDistance, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).addScaledVector(direction, distance);
      controls.update();
    });
    case 'SET_CAMERA_VIEW': {
      const views = new Set(['general', 'front', 'back', 'side', 'top', 'bottom', 'internal']);
      if (!views.has(payload.view)) return { ok: false, reason: 'invalid-camera-view' };
      cameraPreset(payload.view); return { ok: true };
    }
    case 'UNDO_ACTION': stopMotion(true); return { ok: manager.undo() };
    case 'REDO_ACTION': stopMotion(true); return { ok: manager.redo() };
    case 'HIDE_ALL': return simple('Ocultar todas as estruturas', () => { Object.values(structureGroups).forEach((group) => { group.visible = false; }); isolationMode = null; isolationVisibility = null; selectedId = null; refreshMaterials(); syncControls(); detailPanel.innerHTML = '<div class="detail-kicker"><i class="detail-pulse" aria-hidden="true"></i> LEITURA CIENTÍFICA</div><h4>Nenhuma estrutura visível</h4><p>Use “Exibir todas” para recuperar o modelo.</p>'; });
    case 'SHOW_ALL': return simple('Exibir todas as estruturas', () => { Object.values(structureGroups).forEach((group) => { group.visible = true; }); isolationMode = null; isolationVisibility = null; refreshMaterials(); syncControls(); });
    default: return { ok: false, reason: 'unknown-command' };
  }
}

function findStructureAtClientPosition(clientX, clientY) {
  if (!cellRoot) return null;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const candidates = [];
  for (const hit of raycaster.intersectObject(cellRoot, true)) {
    let node = hit.object;
    while (node && node !== cellRoot) {
      const id = node.userData.bioversoId || (structureData.some((item) => item.id === node.name) ? node.name : null);
      if (id && structureGroups[id] && structureGroups[id].visible) { candidates.push({ id, distance: hit.distance }); break; }
      node = node.parent;
    }
  }
  const envelope = new Set(['cell_capsule', 'cell_wall', 'plasma_membrane', 'cytoplasm']);
  const specificComponents = new Set(['chromosomal_dna', 'nucleoid', 'ribosomes', 'plasmids', 'flagellum', 'fimbriae', 'pili']);
  return candidates.find((candidate) => specificComponents.has(candidate.id))?.id
    || candidates.find((candidate) => !envelope.has(candidate.id))?.id || candidates[0]?.id || null;
}

function selectAtClientPosition(clientX, clientY) {
  if (!cellRoot) return false;
  const selected = findStructureAtClientPosition(clientX, clientY);
  return selected ? selectStructure(selected) : false;
}

function handlePointerDown(event) {
  if (event.button !== undefined && event.button !== 0) return;
  pointerStart.set(event.pointerId, { x: event.clientX, y: event.clientY });
}
function handlePointerUp(event) {
  const start = pointerStart.get(event.pointerId); pointerStart.delete(event.pointerId);
  if (!start || !cellRoot || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;
  selectAtClientPosition(event.clientX, event.clientY);
}

function addButtonHandler(selector, handler) {
  document.querySelectorAll(selector).forEach((button) => button.addEventListener('click', handler));
}

function renderViewOptions() {
  const names = { general: 'Geral', front: 'Frontal', side: 'Lateral', top: 'Superior', bottom: 'Inferior', internal: 'Interna' };
  document.querySelectorAll('[data-camera-view]').forEach((button) => {
    button.title = `Visão ${names[button.dataset.cameraView] || button.dataset.cameraView}`;
    button.addEventListener('click', () => cameraPreset(button.dataset.cameraView));
  });
}

function initializeControls() {
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointerup', handlePointerUp);
  document.querySelector('[data-zoom-in]')?.addEventListener('click', () => dispatch('ZOOM_IN'));
  document.querySelector('[data-zoom-out]')?.addEventListener('click', () => dispatch('ZOOM_OUT'));
  document.querySelector('[data-reset-view]')?.addEventListener('click', restoreAll);
  document.querySelector('[data-auto-rotate]')?.addEventListener('click', () => {
    stopMotion(true);
    manager?.run(controls.autoRotate ? 'Pausar rotação automática' : 'Ativar rotação automática', () => { controls.autoRotate = !controls.autoRotate; syncControls(); });
    setStatus(controls.autoRotate ? 'Rotação automática ativada; arraste para controlar manualmente ou pause no mesmo botão.' : 'Rotação automática pausada.', 'ready');
  });
  document.querySelector('[data-isolate]')?.addEventListener('click', () => applyIsolation(document.querySelector('[data-isolation-mode]')?.value || 'full'));
  document.querySelector('[data-toggle-selected]')?.addEventListener('click', () => { if (selectedId) visibilityAction(selectedId, !structureGroups[selectedId].visible); });
  document.querySelector('[data-transparency]')?.addEventListener('pointerdown', () => manager?.begin(`Ajustar transparência de ${structureData.find((item) => item.id === selectedId)?.name || 'estrutura'}`));
  document.querySelector('[data-transparency]')?.addEventListener('input', (event) => {
    if (!selectedId) return;
    structureOpacity[selectedId] = Math.max(0.1, Math.min(1, Number(event.target.value) / 100));
    applyMaterialState(selectedId); syncControls();
  });
  document.querySelector('[data-transparency]')?.addEventListener('change', () => stopMotion(true));

  const globalRange = document.querySelector('[data-explosion]');
  globalRange?.addEventListener('pointerdown', () => { cancelGuidedSequence(); manager?.begin('Desmontagem didática'); });
  globalRange?.addEventListener('keydown', () => { cancelGuidedSequence(); manager?.begin('Desmontagem didática'); });
  globalRange?.addEventListener('input', (event) => setExplosion(event.target.value, { animated: true, commit: false, begin: false }));
  globalRange?.addEventListener('change', () => stopMotion(true));
  document.querySelector('[data-explosion-toggle]')?.addEventListener('click', () => explosionAmount > 0.01 || Object.values(manualExplosion).some((value) => value > 0.01) ? reassembleAll() : setExplosion(100));

  const selectedRange = document.querySelector('[data-selected-explode]');
  selectedRange?.addEventListener('pointerdown', () => { cancelGuidedSequence(); manager?.begin(`Separar ${structureData.find((item) => item.id === selectedId)?.name || 'estrutura'}`); });
  selectedRange?.addEventListener('keydown', () => { cancelGuidedSequence(); manager?.begin(`Separar ${structureData.find((item) => item.id === selectedId)?.name || 'estrutura'}`); });
  selectedRange?.addEventListener('input', (event) => {
    if (!selectedId) return;
    setManualExplosion(selectedId, event.target.value, { animated: true, commit: false, begin: false });
  });
  selectedRange?.addEventListener('change', () => stopMotion(true));

  addButtonHandler('[data-undo]', () => { stopMotion(true); if (manager?.undo()) setStatus('Última ação desfeita.', 'ready'); });
  addButtonHandler('[data-redo]', () => { stopMotion(true); if (manager?.redo()) setStatus('Ação refeita.', 'ready'); });
  addButtonHandler('[data-focus-selected]', focusStructure);
  addButtonHandler('[data-show-all]', () => dispatch('SHOW_ALL'));
  addButtonHandler('[data-hide-all]', () => dispatch('HIDE_ALL'));
  addButtonHandler('[data-isolate-advanced]', () => applyIsolation(document.querySelector('[data-isolation-mode]')?.value || 'full'));
  addButtonHandler('[data-highlight-clear]', () => dispatch('DESELECT'));
  addButtonHandler('[data-highlight-context]', () => {
    if (!selectedId) return;
    manager?.run(highlightContextEnabled ? 'Desativar destaque contextual' : 'Destacar estruturas relacionadas', () => { highlightContextEnabled = !highlightContextEnabled; refreshMaterials(); syncControls(); });
    setStatus(highlightContextEnabled ? 'Estruturas relacionadas destacadas em azul; use o mesmo controle para desativar.' : 'Destaque contextual removido.', 'ready');
  });
  addButtonHandler('[data-toggle-ids]', () => {
    idsVisible = !idsVisible;
    const line = detailPanel.querySelector('[data-structure-id-line]');
    if (line) line.hidden = !idsVisible;
    syncControls();
  });
  addButtonHandler('[data-explode-next]', () => {
    const steps = [0, 25, 50, 75, 100];
    const next = steps.find((value) => value > Math.round(explosionAmount * 100) + 1) ?? 0;
    setExplosion(next);
  });
  addButtonHandler('[data-explode-prev]', () => {
    const steps = [0, 25, 50, 75, 100];
    const previous = steps.filter((value) => value < Math.round(explosionAmount * 100) - 1).at(-1) ?? 0;
    setExplosion(previous);
  });
  addButtonHandler('[data-explode-sequence]', async (event) => {
    const button = event.currentTarget;
    if (button.dataset.running === 'true') { guidedSequenceToken++; stopMotion(true); button.dataset.running = 'false'; button.textContent = 'Reproduzir sequência'; setStatus('Sequência guiada pausada.', 'ready'); return; }
    stopMotion(true);
    const token = ++guidedSequenceToken;
    manager?.begin('Sequência de desmontagem guiada');
    explosionAmount = 0;
    manualExplosion = Object.fromEntries(Object.keys(structureGroups).map((id) => [id, 0]));
    Object.entries(structureGroups).forEach(([, group]) => group.position.copy(group.userData.defaultPosition));
    syncControls();
    button.dataset.running = 'true'; button.textContent = 'Sequência ativa — pausar';
    for (const [index, step] of [25, 50, 75, 100].entries()) {
      if (token !== guidedSequenceToken) return;
      setStatus(`Etapa ${index + 1} de 4: separação didática em ${step}%.`, 'ready');
      setExplosion(step, { animated: true, commit: false, begin: false });
      await new Promise((resolve) => window.setTimeout(resolve, reduceMotion ? 0 : 460));
    }
    if (token === guidedSequenceToken) {
      manager?.commit(); button.dataset.running = 'false'; button.textContent = 'Reproduzir sequência';
      setStatus('Sequência de desmontagem concluída. As distâncias são didáticas e não representam um processo biológico natural.', 'ready');
    }
  });

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /INPUT|TEXTAREA|SELECT|BUTTON/.test(target.tagName))) {
      if (!(target === canvas && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', '+', '-', '=', '0'].includes(event.key))) return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); dispatch(event.shiftKey ? 'REDO_ACTION' : 'UNDO_ACTION'); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); dispatch('REDO_ACTION'); return; }
    if (event.target !== canvas) return;
    const commands = { ArrowLeft: 'ROTATE_LEFT', ArrowRight: 'ROTATE_RIGHT', ArrowUp: 'ROTATE_UP', ArrowDown: 'ROTATE_DOWN', '+': 'ZOOM_IN', '=': 'ZOOM_IN', '-': 'ZOOM_OUT', '0': 'RESET_CAMERA', f: 'FOCUS_STRUCTURE' };
    const command = commands[event.key] || commands[event.key.toLowerCase()];
    if (command) { event.preventDefault(); dispatch(command); }
  });
}

async function runFunctionalSelfTest() {
  const results = [];
  const check = (label, condition) => results.push({ label, pass: Boolean(condition) });
  const waitFor = (predicate, timeout = 4500) => new Promise((resolve) => {
    const started = performance.now();
    const poll = () => {
      if (predicate()) return resolve(true);
      if (performance.now() - started >= timeout) return resolve(false);
      window.setTimeout(poll, 60);
    };
    poll();
  });
  const state = () => window.bioverso3D.getState();
  const visibleCount = () => Object.values(state().visible).filter(Boolean).length;
  try {
    check('GLB carregado com 11 IDs estáveis', state().loaded && state().structureCount === 11);
    selectStructure('ribosomes');
    check('Seleção atualiza estrutura e painel', state().selectedId === 'ribosomes' && detailPanel.querySelector('h4')?.textContent === 'Ribossomos');
    dispatch('HIDE_STRUCTURE', { structureId: 'cell_wall' });
    check('Ocultar altera visibilidade real', state().visible.cell_wall === false);
    dispatch('SHOW_STRUCTURE', { structureId: 'cell_wall' });
    check('Exibir restaura visibilidade real', state().visible.cell_wall === true);
    const beforeOpacity = state().opacity.cell_wall;
    dispatch('SET_TRANSPARENCY', { structureId: 'cell_wall', opacity: 0.42 });
    check('Transparência fica registrada no estado', state().opacity.cell_wall === 0.42 && beforeOpacity === 1);
    dispatch('ISOLATE_STRUCTURE', { structureId: 'ribosomes', mode: 'full' });
    check('Isolamento completo deixa apenas a estrutura escolhida', visibleCount() === 1);
    dispatch('ISOLATE_STRUCTURE', { structureId: 'ribosomes', mode: 'full' });
    check('Sair do isolamento preserva estrutura previamente oculta', visibleCount() === 11);
    dispatch('EXPLODE_ALL', { amount: 65 });
    const globalMotionFinished = await waitFor(() => Math.abs(state().positions.cell_wall[1] - state().defaults.cell_wall[1]) > 0.2);
    check('Desmontagem altera posições reais', globalMotionFinished);
    dispatch('EXPLODE_STRUCTURE', { structureId: 'ribosomes', amount: 55 });
    await waitFor(() => Math.abs(state().positions.ribosomes[1] - state().defaults.ribosomes[1]) > 0.2);
    check('Desmontagem manual de estrutura independente', state().manualExplosion.ribosomes === 0.55);
    dispatch('UNDO_ACTION');
    check('Desfazer reverte ação manual sem apagar desmontagem global', state().manualExplosion.ribosomes === 0 && state().explosionAmount === 0.65);
    dispatch('REDO_ACTION');
    check('Refazer recupera a ação manual', state().manualExplosion.ribosomes === 0.55);
    dispatch('REASSEMBLE_ALL');
    const reassemblyFinished = await waitFor(() => Math.abs(state().positions.cell_wall[1] - state().defaults.cell_wall[1]) < 0.001);
    check('Reunir tudo restaura deslocamentos globais e manuais', reassemblyFinished && state().explosionAmount === 0 && Object.values(state().manualExplosion).every((value) => value === 0));
    dispatch('UNDO_ACTION');
    check('Desfazer reúne restaura o estado combinado anterior', state().explosionAmount === 0.65 && state().manualExplosion.ribosomes === 0.55);
    dispatch('REDO_ACTION');
    check('Refazer reúne preserva o estado reorganizado', state().explosionAmount === 0 && state().manualExplosion.ribosomes === 0);
    dispatch('RESTORE_MODEL');
    const restoreFinished = await waitFor(() => Math.abs(state().positions.cell_wall[1] - state().defaults.cell_wall[1]) < 0.001);
    check('Restaurar tudo recupera visibilidade, opacidade, posição e câmera', restoreFinished && visibleCount() === 11 && state().opacity.cell_wall === 1 && state().explosionAmount === 0 && !state().selectedId);
    check('Controles de câmera e desfazer/refazer estão conectados', Boolean(document.querySelector('[data-camera-view="top"]')) && !document.querySelector('[data-undo]').disabled);
  } catch (error) {
    results.push({ label: `Erro durante autotestes: ${error.message}`, pass: false });
  }
  const passed = results.filter((result) => result.pass).length;
  const report = document.createElement('section');
  report.className = 'phase4-qa-report'; report.dataset.phase4TestResults = `${passed}/${results.length}`;
  report.setAttribute('role', 'status'); report.setAttribute('aria-live', 'polite');
  report.style.cssText = 'margin:12px 0;padding:12px;border:1px solid rgba(33,214,162,.35);border-radius:6px;background:#0d1e30;color:#dce9ed;font:11px/1.65 system-ui,sans-serif;';
  const heading = document.createElement('strong'); heading.textContent = `Autotestes da Fase 4 · ${passed}/${results.length} passaram`;
  const list = document.createElement('ul'); list.style.cssText = 'margin:8px 0 0;padding-left:18px;';
  results.forEach((result) => { const li = document.createElement('li'); li.textContent = `${result.pass ? '✓' : '✗'} ${result.label}`; li.style.color = result.pass ? '#9de2cb' : '#ff9c9c'; list.append(li); });
  report.append(heading, list); document.querySelector('.lab-shell-note')?.after(report);
  setStatus(`Autotestes da Fase 4: ${passed}/${results.length} passaram.`, passed === results.length ? 'ready' : 'error');
  if (passed !== results.length) console.error('BIOVERSO Phase 4 self-test failures:', results.filter((result) => !result.pass));
}

createRenderer();
initializeControls();
loadModel();

window.bioversoInteraction = {
  dispatch,
  beginGesture: (label = 'Explorar com gestos') => { if (!manager || !cellRoot) return false; gestureInputActive = true; stopMotion(true); manager.begin(label); return true; },
  endGesture: () => { gestureInputActive = false; return manager?.commit() || false; },
  isGestureActive: () => gestureInputActive,
  structureAt: (clientX, clientY) => findStructureAtClientPosition(clientX, clientY),
  getHistory: () => manager?.getHistoryState() || null,
  getState: () => window.bioverso3D?.getState(),
};
window.bioverso3D = {
  selectStructure,
  setVisibility: (id, visible) => visibilityAction(id, visible),
  resetLab: restoreAll,
  getState: () => ({
    loaded: Boolean(cellRoot), selectedId, arActive: Boolean(arSession), arPlaced, arScaleMeters, arAnchorAvailable: Boolean(arAnchor),
    visible: Object.fromEntries(Object.entries(structureGroups).map(([id, group]) => [id, group.visible])),
    positions: Object.fromEntries(Object.entries(structureGroups).map(([id, group]) => [id, group.position.toArray()])),
    defaults: Object.fromEntries(Object.entries(structureGroups).map(([id, group]) => [id, group.userData.defaultPosition.toArray()])),
    opacity: { ...structureOpacity }, manualExplosion: { ...manualExplosion }, explosionAmount,
    isolationMode, cameraDistance: controls ? camera.position.distanceTo(controls.target) : null,
    autoRotate: Boolean(controls?.autoRotate), structureCount: Object.keys(structureGroups).length,
  }),
};

window.bioversoARViewer = { beginAR, endAR, placeAtCurrentHit, prepareReposition, getState: () => ({ active: Boolean(arSession), placed: arPlaced, anchorAvailable: Boolean(arAnchor), hitDetected: Boolean(arLastHit), scaleMeters: arScaleMeters }) };
window.addEventListener('pagehide', () => {
  if (arSession) void endAR();
  if (activeMotion) cancelAnimationFrame(activeMotion.frame);
  controls?.dispose();
  renderer?.setAnimationLoop(null);
  renderer?.dispose();
});
