import { detectARSupport, explainARSupport, requestARSession, arErrorMessage } from './ar-session-service.js';

const panel = document.querySelector('[data-ar-panel]');
if (!panel) throw new Error('Painel AR do BIOVERSO não encontrado.');
const $ = (selector) => panel.querySelector(selector);
const startButton = $('[data-ar-start]');
const stopButton = $('[data-ar-stop]');
const placeButton = $('[data-ar-place]');
const repositionButton = $('[data-ar-reposition]');
const supportText = $('[data-ar-support]');
const statusText = $('[data-ar-status]');
const fallbackButton = $('[data-ar-fallback-open]');
const altWrap = $('[data-ar-alternative]');
const altMount = $('[data-ar-alternative-mount]');
const handTab = document.querySelector('[data-mode="maos"]');
const arTab = document.querySelector('[data-mode="ar"]');
let compatibility = explainARSupport();
let checking = false;
let externalViewer = null;
let externalViewerLoaded = false;
let active = false;
let investigationStep = -1;

const investigation = [
  { title: '1 · Observe', text: 'Posicione a célula em uma superfície real e observe sua organização. Primeiro, use “Posicionar célula” depois de o aparelho encontrar a superfície.' },
  { title: '2 · Identifique', text: 'Escolha uma estrutura na lista científica ao lado: cápsula, parede celular, membrana, citoplasma, nucleoide ou ribossomos. O destaque usa o mesmo modelo do laboratório.' },
  { title: '3 · Investigue', text: 'Com uma estrutura selecionada, isole-a pelos controles do painel científico e observe a descrição, função e localização cadastradas.' },
  { title: '4 · Experimente', text: 'Use “Separar estruturas” ou a fala para uma desmontagem visual didática. Isso não representa um processo biológico natural; “Reunir estruturas” recupera a disposição.' },
  { title: '5 · Explique', text: 'Pergunta para pensar: como a membrana plasmática e a parede celular diferem? Consulte as descrições científicas ou peça a explicação por voz. Nesta fase não há avaliação aberta automática.' },
];

function setStatus(message, state = 'ready') {
  statusText.textContent = message;
  const badge = panel.querySelector('[data-ar-live-indicator]');
  if (badge) badge.dataset.state = state;
}

function syncButtons() {
  const loaded = Boolean(window.bioverso3D?.getState?.()?.loaded);
  startButton.disabled = active || !loaded || compatibility.supported === false || checking;
  stopButton.hidden = !active;
  stopButton.disabled = !active;
  const placementState = window.bioversoARViewer?.getState?.();
  const placed = Boolean(placementState?.placed);
  placeButton.hidden = !active || placed;
  placeButton.disabled = !active || !placementState?.hitDetected;
  repositionButton.hidden = !active || !placed;
  repositionButton.disabled = !active;
  fallbackButton.disabled = active;
  panel.dataset.active = String(active);
  const cameraIndicator = panel.querySelector('[data-ar-live-indicator] span');
  if (cameraIndicator) cameraIndicator.textContent = active ? 'CÂMERA ATIVA' : 'AR';
  const manipulation = $('[data-ar-manipulation]');
  if (manipulation) manipulation.hidden = !active || !placed;
}

async function refreshSupport() {
  if (checking) return compatibility;
  checking = true;
  compatibility = explainARSupport();
  supportText.textContent = compatibility.message;
  syncButtons();
  if (compatibility.supported !== false) compatibility = await detectARSupport();
  supportText.textContent = compatibility.message;
  if (compatibility.supported === false) {
    fallbackButton.hidden = false;
    setStatus('WebXR imersivo indisponível neste contexto; nenhum AR foi iniciado.', 'unsupported');
  } else if (compatibility.supported === true) {
    fallbackButton.hidden = false;
    setStatus('Compatibilidade preliminar detectada. Hit-test, câmera, iluminação e estabilidade só se confirmam ao iniciar e testar no aparelho.', 'ready');
  }
  checking = false;
  syncButtons();
  return compatibility;
}

function stopHandCameraForAR() {
  const hands = window.bioversoHands;
  if (hands?.isActive?.()) {
    setStatus('Desligando a câmera de gestos antes de iniciar AR…', 'busy');
    // stopCamera interrompe o MediaStream antes de devolver sua Promise.
    void hands.stopCamera();
  }
  if (handTab) {
    handTab.disabled = true;
    handTab.title = 'Encerre a sessão AR antes de usar a câmera de gestos.';
    handTab.setAttribute('aria-describedby', 'ar-hand-conflict-note');
  }
  const conflictNote = document.querySelector('[data-ar-hand-conflict]');
  if (conflictNote) conflictNote.hidden = false;
}

function restoreHandMode() {
  if (handTab) {
    handTab.disabled = false;
    handTab.removeAttribute('title');
    handTab.removeAttribute('aria-describedby');
  }
  const conflictNote = document.querySelector('[data-ar-hand-conflict]');
  if (conflictNote) conflictNote.hidden = true;
}

async function startAR() {
  const detected = compatibility;
  if (detected.supported !== true) {
    if (!checking) void refreshSupport();
    setStatus(detected.message, 'unsupported');
    return;
  }
  if (!window.bioverso3D?.getState?.()?.loaded || !window.bioversoARViewer) {
    setStatus('Aguarde o modelo 3D terminar de carregar.', 'busy');
    return;
  }
  startButton.disabled = true;
  setStatus('Solicitando sessão WebXR. O navegador poderá pedir acesso à câmera; o BIOVERSO não grava imagens.', 'busy');
  stopHandCameraForAR();
  let session;
  try {
    // Solicita a sessão diretamente no gesto de clique, antes de outros awaits,
    // preservando a ativação transitória exigida por navegadores WebXR.
    const sessionRequest = requestARSession({ xr: navigator.xr, domOverlayRoot: document.querySelector('.lab-shell') });
    session = await sessionRequest;
    await window.bioversoARViewer.beginAR(session);
    active = true;
    setStatus('Sessão AR ativa. Mova o aparelho lentamente para procurar uma superfície horizontal.', 'busy');
    syncButtons();
  } catch (error) {
    try { if (session && session.end) await session.end(); } catch {}
    active = false;
    restoreHandMode();
    setStatus(arErrorMessage(error), 'error');
    syncButtons();
    await refreshSupport();
  }
}

async function stopAR() {
  try { await window.bioversoARViewer?.endAR(); }
  finally {
    active = false;
    restoreHandMode();
    setStatus('Sessão AR encerrada. O laboratório 3D e o estado científico da célula continuam disponíveis.', 'ready');
    syncButtons();
  }
}

function updateStateFromViewer(event) {
  const { code, message, state } = event.detail || {};
  if (code === 'session-active') active = true;
  if (code === 'session-ended') { active = false; restoreHandMode(); }
  if (message) setStatus(message, state || 'ready');
  const placement = window.bioversoARViewer?.getState?.();
  if (placement) {
    placeButton.hidden = !active || placement.placed;
    repositionButton.hidden = !active || !placement.placed;
  }
  syncButtons();
}

async function loadExternalViewer() {
  if (externalViewerLoaded) return externalViewer;
  setStatus('Carregando visualizador alternativo. Essa opção solicita um componente público externo somente após seu clique.', 'busy');
  const script = document.createElement('script');
  script.type = 'module';
  script.src = 'https://unpkg.com/@google/model-viewer/dist/model-viewer.min.js';
  script.crossOrigin = 'anonymous';
  const loaded = new Promise((resolve, reject) => {
    script.addEventListener('load', resolve, { once: true });
    script.addEventListener('error', () => reject(new Error('Não foi possível carregar o componente externo do visualizador.')), { once: true });
  });
  document.head.append(script);
  await loaded;
  await customElements.whenDefined('model-viewer');
  externalViewer = document.createElement('model-viewer');
  externalViewer.setAttribute('src', new URL('../models/prokaryotic-cell/cell.glb', import.meta.url).href);
  externalViewer.setAttribute('alt', 'Modelo BIOVERSO da célula procarionte esquemática');
  externalViewer.setAttribute('ar', '');
  externalViewer.setAttribute('ar-modes', 'webxr scene-viewer quick-look');
  externalViewer.setAttribute('ar-placement', 'floor');
  externalViewer.setAttribute('ar-scale', 'auto');
  externalViewer.setAttribute('camera-controls', '');
  externalViewer.setAttribute('touch-action', 'pan-y');
  externalViewer.setAttribute('shadow-intensity', '0.65');
  externalViewer.setAttribute('loading', 'lazy');
  externalViewer.style.cssText = 'display:block;width:100%;height:min(56vh,440px);background:#071321;border-radius:12px;';
  const nativeARButton = document.createElement('button');
  nativeARButton.slot = 'ar-button';
  nativeARButton.className = 'ar-modelview-button';
  nativeARButton.type = 'button';
  nativeARButton.textContent = 'Ver na minha sala';
  externalViewer.append(nativeARButton);
  externalViewer.addEventListener('load', () => {
    const canAR = Boolean(externalViewer.canActivateAR);
    nativeARButton.hidden = !canAR;
    setStatus(canAR
      ? 'Modelo carregado no visualizador alternativo. O botão “Ver na sala” tenta abrir a experiência AR nativa compatível; estruturas não ficam ligadas ao painel científico nesta opção.'
      : 'O modelo abriu como visualização 3D, mas este aparelho/navegador não confirmou capacidade AR nativa.', canAR ? 'ready' : 'unsupported');
  });
  externalViewer.addEventListener('ar-status', (event) => {
    if (event.detail?.status === 'session-started') setStatus('Visualizador AR externo ativo. Controles científicos avançados ficam indisponíveis fora do Interaction Manager.', 'ready');
    if (event.detail?.status === 'failed') setStatus('O visualizador externo não conseguiu iniciar AR. O laboratório 3D permanece disponível.', 'error');
  });
  altMount.replaceChildren(externalViewer);
  externalViewerLoaded = true;
  return externalViewer;
}

async function openExternalViewer() {
  altWrap.hidden = false;
  fallbackButton.disabled = true;
  try {
    await loadExternalViewer();
  } catch {
    setStatus('O visualizador alternativo não carregou. Verifique a conexão; WebXR e o modo 3D continuam separados.', 'error');
  } finally {
    fallbackButton.disabled = false;
  }
}

function setInvestigationStep(index) {
  if (index < 0 || index >= investigation.length) return;
  const state = window.bioversoARViewer?.getState?.();
  if (index === 1 && !state?.placed) {
    setStatus('Primeiro posicione a célula numa superfície real para iniciar a investigação em AR.', 'busy');
    return;
  }
  if (index === 2 && !window.bioverso3D?.getState?.()?.selectedId) {
    setStatus('Selecione uma estrutura no painel científico e depois avance para investigá-la.', 'busy');
    document.querySelector('[data-structure-list]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  investigationStep = index;
  panel.querySelector('[data-ar-investigation-step]').textContent = `${investigation[index].title} — ${investigation[index].text}`;
  const next = panel.querySelector('[data-ar-investigation-next]');
  next.textContent = index === investigation.length - 1 ? 'Concluir roteiro' : 'Próxima etapa';
  next.dataset.index = String(index);
  if (index === 2) window.bioversoInteraction?.dispatch('ISOLATE_STRUCTURE', { structureId: window.bioverso3D.getState().selectedId, mode: 'context' });
  if (index === 3) window.bioversoInteraction?.dispatch('EXPLODE_ALL', { amount: 35 });
  if (index === 4) {
    document.querySelector('[data-mode="voz"]')?.setAttribute('aria-label', 'Abrir comandos de voz para perguntar sobre a célula');
  }
}

startButton.addEventListener('click', startAR);
stopButton.addEventListener('click', stopAR);
placeButton.addEventListener('click', () => window.bioversoARViewer?.placeAtCurrentHit());
repositionButton.addEventListener('click', () => window.bioversoARViewer?.prepareReposition());
panel.querySelector('[data-ar-rotate-left]')?.addEventListener('click', () => window.bioversoInteraction?.dispatch('AR_ROTATE_LEFT'));
panel.querySelector('[data-ar-rotate-right]')?.addEventListener('click', () => window.bioversoInteraction?.dispatch('AR_ROTATE_RIGHT'));
panel.querySelector('[data-ar-scale-up]')?.addEventListener('click', () => window.bioversoInteraction?.dispatch('AR_SCALE_UP'));
panel.querySelector('[data-ar-scale-down]')?.addEventListener('click', () => window.bioversoInteraction?.dispatch('AR_SCALE_DOWN'));
panel.querySelector('[data-ar-reset-pose]')?.addEventListener('click', () => window.bioversoInteraction?.dispatch('AR_RESET_POSE'));
fallbackButton.addEventListener('click', openExternalViewer);
panel.querySelector('[data-ar-fallback-close]')?.addEventListener('click', () => { altWrap.hidden = true; });
panel.querySelector('[data-ar-investigation-start]')?.addEventListener('click', () => setInvestigationStep(0));
panel.querySelector('[data-ar-investigation-next]')?.addEventListener('click', (event) => {
  if (investigationStep < 0) return setInvestigationStep(0);
  if (investigationStep === investigation.length - 1) { investigationStep = -1; panel.querySelector('[data-ar-investigation-step]').textContent = 'Roteiro concluído. Você pode continuar explorando o mesmo modelo e consultar as explicações cadastradas.'; event.currentTarget.textContent = 'Próxima etapa'; return; }
  setInvestigationStep(investigationStep + 1);
});
panel.querySelector('[data-ar-investigation-reset]')?.addEventListener('click', () => { investigationStep = -1; panel.querySelector('[data-ar-investigation-step]').textContent = 'Roteiro fechado, com cinco etapas de observação e investigação sem avaliação automática.'; panel.querySelector('[data-ar-investigation-next]').textContent = 'Próxima etapa'; });

document.querySelectorAll('[data-mode]').forEach((tab) => tab.addEventListener('click', () => {
  panel.hidden = tab.dataset.mode !== 'ar' && !active;
  if (tab.dataset.mode === 'ar') void refreshSupport();
}));
document.querySelectorAll('[data-open-ar]').forEach((link) => link.addEventListener('click', () => {
  arTab?.click();
  document.querySelector('#laboratorio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}));
window.addEventListener('bioverso:ar-status', updateStateFromViewer);
window.addEventListener('bioverso:model-ready', syncButtons);
window.addEventListener('pagehide', () => { if (active) void stopAR(); });

fallbackButton.hidden = false;
void refreshSupport();
syncButtons();
