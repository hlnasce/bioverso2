import { classifyHand, mirroredClientPoint, smoothPoint, StableGestureGate, SENSITIVITY, zoomFactor } from './gesture-core.js';

const panel = document.querySelector('[data-hand-panel]');
if (panel) {
  const video = panel.querySelector('[data-hand-video]');
  const empty = panel.querySelector('[data-hand-preview-empty]');
  const status = panel.querySelector('[data-hand-status]');
  const statusText = panel.querySelector('[data-hand-status-text]');
  const startButton = panel.querySelector('[data-hand-start]');
  const pauseButton = panel.querySelector('[data-hand-pause]');
  const stopButton = panel.querySelector('[data-hand-stop]');
  const previewButton = panel.querySelector('[data-hand-preview-toggle]');
  const calibrateButton = panel.querySelector('[data-hand-calibrate]');
  const sensitivity = panel.querySelector('[data-hand-sensitivity]');
  const calibrationText = panel.querySelector('[data-hand-calibration]');
  const countText = panel.querySelector('[data-hand-count]');
  const gestureText = panel.querySelector('[data-hand-gesture]');
  const confidenceText = panel.querySelector('[data-hand-confidence]');
  const guidance = panel.querySelector('[data-hand-guidance]');
  const cameraBadge = panel.querySelector('[data-hand-camera-badge]');
  const cursor = panel.querySelector('[data-hand-cursor]');
  const stage = document.querySelector('.workspace-stage');
  const VERSION = '1.2.3';
  const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`;
  const MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  let stream = null, landmarker = null, raf = 0, paused = false, destroyed = false, previewVisible = true;
  let previousInference = 0, lastSeen = 0, smoothedPointer = null, lastCenter = null, lastTwoHandDistance = null, lastHoverAt = 0;
  let pinchLatched = false, stable = new StableGestureGate(3), gestureTransaction = false;
  let gestureIdleTimer = 0, calibrationTimer = 0, calibrationFrames = 0, calibrationActive = false;

  function setStatus(label, state = 'ready') { statusText.textContent = label; status.dataset.state = state; }
  function updateReadyButtons(ready) {
    startButton.disabled = ready; pauseButton.disabled = !ready; stopButton.disabled = !ready;
    previewButton.disabled = !ready; calibrateButton.disabled = !ready;
  }
  function setGesture(label, message) { gestureText.textContent = label; if (message) guidance.textContent = message; }
  function closeGestureTransaction() {
    window.clearTimeout(gestureIdleTimer);
    if (gestureTransaction) { window.bioversoInteraction?.endGesture(); gestureTransaction = false; }
  }
  function beginGestureTransaction(label) {
    window.clearTimeout(gestureIdleTimer);
    if (!gestureTransaction) gestureTransaction = Boolean(window.bioversoInteraction?.beginGesture(label));
    gestureIdleTimer = window.setTimeout(closeGestureTransaction, 380);
  }
  function resetTracking() {
    stable.reset(); smoothedPointer = null; lastCenter = null; lastTwoHandDistance = null; pinchLatched = false;
    cursor.hidden = true; cursor.removeAttribute('data-hover'); cursor.removeAttribute('data-pinch'); closeGestureTransaction();
  }
  function getClientPoint(point) { return mirroredClientPoint(point, stage.getBoundingClientRect()); }
  function updateCursor(point, now) {
    smoothedPointer = smoothPoint(smoothedPointer, point);
    const client = getClientPoint(smoothedPointer);
    cursor.hidden = false; cursor.style.left = `${client.x}px`; cursor.style.top = `${client.y}px`;
    if (now - lastHoverAt > 75) {
      lastHoverAt = now;
      const id = window.bioversoInteraction?.structureAt(client.x, client.y) || '';
      cursor.toggleAttribute('data-hover', Boolean(id)); cursor.dataset.structure = id;
      guidance.textContent = id ? `Cursor sobre a estrutura “${id}”. Feche a pinça para selecionar; abrir a mão não altera o modelo.` : 'Cursor virtual ativo. Aponte para uma estrutura; fechar a pinça seleciona.';
    }
    return client;
  }
  function updateTwoHandZoom(hands, now) {
    const distance = Math.hypot(hands[0].center.x - hands[1].center.x, hands[0].center.y - hands[1].center.y);
    const threshold = (SENSITIVITY[sensitivity.value] || SENSITIVITY.medium).zoom;
    if (lastTwoHandDistance !== null) {
      const factor = zoomFactor(lastTwoHandDistance, distance, threshold);
      if (factor !== 1) {
        beginGestureTransaction('Controle de zoom com duas mãos');
        const result = window.bioversoInteraction?.dispatch('GESTURE_ZOOM', { factor });
        setGesture(factor < 1 ? 'Zoom aproximando' : 'Zoom afastando', result?.ok ? 'Duas mãos controlando o zoom. Aproxime ou afaste-as gradualmente.' : 'Não foi possível aplicar o zoom agora.');
      } else if (now - lastSeen < 220) setGesture('Duas mãos detectadas', 'Mova as mãos para afastá-las ou aproximá-las e controlar o zoom.');
    } else setGesture('Duas mãos detectadas', 'Mova as mãos para afastá-las ou aproximá-las e controlar o zoom.');
    lastTwoHandDistance = distance; lastCenter = null; pinchLatched = false;
  }
  function processOneHand(hand) {
    const limits = SENSITIVITY[sensitivity.value] || SENSITIVITY.medium;
    const gesture = stable.update(hand.gesture);
    const client = updateCursor(hand.index, performance.now());
    if (gesture === 'point') {
      setGesture('Apontar', 'Cursor virtual ativo. Feche polegar e indicador para selecionar a estrutura indicada.');
      lastCenter = null; pinchLatched = false; return;
    }
    if (gesture === 'pinch') {
      cursor.dataset.pinch = 'true';
      setGesture('Pinça detectada', 'Pinça confirmada. A seleção ocorre uma vez ao fechar, somente se houver uma estrutura sob o cursor.');
      if (!pinchLatched) {
        pinchLatched = true;
        const id = cursor.dataset.structure;
        if (id) {
          closeGestureTransaction();
          const result = window.bioversoInteraction?.dispatch('SELECT_AT_POSITION', { clientX: client.x, clientY: client.y });
          guidance.textContent = result?.ok ? `Estrutura selecionada: ${id}.` : 'Não foi possível selecionar essa estrutura; aponte para outra parte visível.';
        } else guidance.textContent = 'Nenhuma estrutura detectada sob o cursor. Aponte para a célula antes de fechar a pinça.';
      }
      lastCenter = null; return;
    }
    cursor.removeAttribute('data-pinch'); pinchLatched = false;
    if (gesture === 'open') {
      setGesture('Mão aberta · rotação', 'Mova a mão aberta lateralmente ou para cima/baixo para girar; pare para encerrar o comando.');
      if (lastCenter) {
        const dx = hand.center.x - lastCenter.x, dy = hand.center.y - lastCenter.y;
        if (Math.hypot(dx, dy) > limits.motion) {
          beginGestureTransaction('Rotação da célula por gestos');
          const result = window.bioversoInteraction?.dispatch('GESTURE_ROTATE', { deltaX: dx * 1.45, deltaY: dy * 1.45 });
          if (!result?.ok) guidance.textContent = 'A rotação gestual está temporariamente indisponível.';
        }
      }
      lastCenter = hand.center; return;
    }
    lastCenter = null;
    if (!gestureTransaction) setGesture('Aguardando gesto', 'Aponte para posicionar o cursor, faça uma pinça para selecionar, abra a mão para girar ou use as duas mãos para zoom.');
  }
  function processFrame(now) {
    if (destroyed || !stream || paused) return;
    if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || now - previousInference < 65) { raf = requestAnimationFrame(processFrame); return; }
    previousInference = now;
    try {
      const result = landmarker.detectForVideo(video, now);
      const hands = (result.landmarks || []).map((points) => classifyHand(points, sensitivity.value)).filter(Boolean);
      countText.textContent = String(hands.length);
      const categories = result.handedness || [];
      const confidence = categories.length ? Math.round(categories.reduce((sum, item) => sum + (item?.[0]?.score || 0), 0) / categories.length * 100) : (hands.length ? 80 : 0);
      confidenceText.textContent = hands.length ? `${confidence}%` : '—';
      if (hands.length) {
        lastSeen = now; if (calibrationActive) calibrationFrames++;
        if (hands.length >= 2) updateTwoHandZoom(hands.slice(0, 2), now);
        else { lastTwoHandDistance = null; processOneHand(hands[0]); }
        setStatus(calibrationActive ? 'Calibrando rastreamento' : 'Gestos reconhecidos', 'ready');
      } else if (now - lastSeen > 320) {
        countText.textContent = '0'; confidenceText.textContent = '—'; resetTracking();
        setGesture('Nenhum', 'Posicione a mão dentro do campo de visão e com iluminação suficiente. Os controles convencionais continuam ativos.');
        setStatus('Aguardando mãos', 'busy');
      }
    } catch (error) {
      console.error('BIOVERSO hand tracking error:', error); void stopCamera();
      setStatus('Falha no processamento; controles convencionais disponíveis', 'error');
      guidance.textContent = 'O reconhecimento parou por uma falha de processamento. Use mouse/toque e tente ativar novamente.'; return;
    }
    raf = requestAnimationFrame(processFrame);
  }
  async function createLandmarker(FilesetResolver, HandLandmarker) {
    const files = await FilesetResolver.forVisionTasks(WASM);
    try {
      return await HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .62, minHandPresenceConfidence: .62, minTrackingConfidence: .58 });
    } catch (gpuError) {
      console.info('BIOVERSO: acelerador gráfico indisponível; usando processamento CPU.', gpuError);
      return HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: .62, minHandPresenceConfidence: .62, minTrackingConfidence: .58 });
    }
  }
  function cameraErrorMessage(error) {
    if (!window.isSecureContext) return 'A câmera exige HTTPS ou localhost. Abra o laboratório por um servidor local seguro.';
    if (error?.name === 'NotAllowedError' || error?.name === 'SecurityError') return 'Permissão da câmera negada. Autorize a câmera nas configurações do navegador ou continue com mouse/toque.';
    if (error?.name === 'NotFoundError' || error?.name === 'DevicesNotFoundError') return 'Nenhuma câmera foi encontrada. Conecte uma webcam ou continue com mouse/toque.';
    if (error?.name === 'NotReadableError' || error?.name === 'TrackStartError') return 'A câmera está ocupada ou não pode ser iniciada. Feche outros aplicativos que a utilizam e tente novamente.';
    if (error?.name === 'OverconstrainedError') return 'A câmera não aceitou as configurações solicitadas. Tente outro dispositivo.';
    return 'Não foi possível iniciar a câmera ou carregar o reconhecedor. Verifique a conexão para os componentes MediaPipe e use mouse/toque enquanto isso.';
  }
  async function startCamera() {
    if (stream || destroyed) return;
    if (window.bioversoARViewer?.getState?.()?.active) {
      setStatus('Câmera reservada pela sessão AR', 'error');
      guidance.textContent = 'Encerre a sessão AR antes de iniciar a câmera dos gestos. Você pode continuar com voz, toque ou teclado.';
      return;
    }
    if (!window.bioversoInteraction?.getState?.()?.loaded) { guidance.textContent = 'Aguarde o modelo 3D terminar de carregar antes de iniciar o controle gestual.'; return; }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('Dispositivo incompatível', 'error'); guidance.textContent = 'Este navegador não oferece acesso seguro à câmera. O laboratório continua disponível por mouse e toque.'; return;
    }
    setStatus('Aguardando autorização da câmera', 'busy');
    guidance.textContent = 'Ao continuar, o navegador pedirá permissão para usar a câmera. O vídeo permanece neste dispositivo e não é gravado.';
    startButton.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } } });
      video.srcObject = stream; await video.play();
      setStatus('Carregando o reconhecedor local', 'busy');
      guidance.textContent = 'Carregando componentes de visão computacional. A câmera está ativa; as imagens não saem do navegador.';
      const vision = await import(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/vision_bundle.mjs`);
      landmarker = await createLandmarker(vision.FilesetResolver, vision.HandLandmarker);
      paused = false; previewVisible = true; video.hidden = false; empty.hidden = true; cameraBadge.hidden = false;
      updateReadyButtons(true); pauseButton.textContent = 'Pausar'; previewButton.textContent = 'Ocultar prévia'; previewButton.setAttribute('aria-pressed', 'true');
      setStatus('Aguardando mãos', 'busy'); guidance.textContent = 'Reconhecimento pronto. Aponte, faça pinça, abra a mão para girar ou use as duas mãos para zoom.';
      raf = requestAnimationFrame(processFrame);
    } catch (error) {
      console.error('BIOVERSO camera/model initialization:', error);
      const message = cameraErrorMessage(error); await stopCamera(); setStatus('Não foi possível iniciar', 'error'); guidance.textContent = message;
    }
  }
  async function stopCamera() {
    if (raf) cancelAnimationFrame(raf); raf = 0; paused = true; resetTracking();
    try { landmarker?.close(); } catch {}
    landmarker = null;
    if (stream) stream.getTracks().forEach((track) => track.stop()); stream = null;
    video.pause(); video.srcObject = null; video.hidden = true; empty.hidden = false; cameraBadge.hidden = true;
    updateReadyButtons(false); startButton.disabled = false; countText.textContent = '0'; confidenceText.textContent = '—';
    setGesture('Nenhum', 'Câmera desligada. Os controles por mouse, teclado e toque continuam disponíveis.'); setStatus('Câmera desligada', 'off');
  }
  window.bioversoHands = { stopCamera, isActive: () => Boolean(stream), isPaused: () => paused };
  startButton.addEventListener('click', startCamera);
  pauseButton.addEventListener('click', () => {
    if (!stream) return; paused = !paused; pauseButton.textContent = paused ? 'Retomar' : 'Pausar';
    if (paused) {
      if (raf) cancelAnimationFrame(raf); raf = 0; resetTracking();
      setStatus('Reconhecimento pausado · câmera ativa', 'busy'); guidance.textContent = 'Rastreamento pausado. A câmera permanece ativa até retomá-la ou desligá-la.';
    } else { setStatus('Aguardando mãos', 'busy'); guidance.textContent = 'Rastreamento retomado. Posicione as mãos diante da câmera.'; raf = requestAnimationFrame(processFrame); }
  });
  stopButton.addEventListener('click', stopCamera);
  previewButton.addEventListener('click', () => {
    if (!stream) return; previewVisible = !previewVisible; video.hidden = !previewVisible; empty.hidden = previewVisible;
    empty.querySelector('b').textContent = previewVisible ? 'Prévia local da câmera' : 'Prévia ocultada · câmera ativa';
    empty.querySelector('small').textContent = previewVisible ? 'O reconhecimento continua local neste dispositivo.' : 'O rastreamento continua ativo mesmo sem exibir o vídeo.';
    previewButton.textContent = previewVisible ? 'Ocultar prévia' : 'Mostrar prévia'; previewButton.setAttribute('aria-pressed', String(previewVisible));
  });
  calibrateButton.addEventListener('click', () => {
    if (!stream || paused) return; window.clearTimeout(calibrationTimer); calibrationFrames = 0; calibrationActive = true;
    calibrationText.textContent = 'Mantenha a mão visível e faça movimentos confortáveis por 3 segundos…'; setStatus('Calibrando', 'busy');
    calibrationTimer = window.setTimeout(() => {
      calibrationActive = false;
      if (calibrationFrames >= 8) { calibrationText.textContent = `Calibração concluída: ${calibrationFrames} quadros com mão detectada. Sensibilidade ${sensitivity.options[sensitivity.selectedIndex].text}.`; setStatus('Gestos reconhecidos', 'ready'); }
      else { calibrationText.textContent = 'Calibração inconclusiva. Ajuste a iluminação e enquadramento; você pode tentar novamente.'; setStatus('Aguardando mãos', 'busy'); }
    }, 3000);
  });
  sensitivity.addEventListener('change', () => { calibrationText.textContent = `Sensibilidade ${sensitivity.options[sensitivity.selectedIndex].text}; configuração aplicada aos próximos gestos.`; });
  document.querySelectorAll('[data-open-hands]').forEach((link) => link.addEventListener('click', () => document.querySelector('[data-mode="maos"]')?.click()));
  document.querySelectorAll('[data-mode]').forEach((tab) => tab.addEventListener('click', () => {
    const active = tab.dataset.mode === 'maos'; panel.hidden = !active;
    if (!active && stream) void stopCamera();
    if (active) {
      document.querySelector('[data-status-title]').textContent = 'Explorar com as mãos';
      document.querySelector('[data-status-badge]').textContent = 'EM TESTES · FASE 5';
      document.querySelector('[data-status-text]').textContent = 'Quatro gestos iniciais: apontar, pinça, rotação e zoom com duas mãos. A câmera só liga após sua ação explícita.';
    }
  }));
  window.addEventListener('pagehide', () => { destroyed = true; void stopCamera(); });
}
