import { VoiceRecognitionService } from './voice-recognition-service.js';
import { VoiceSynthesisService } from './voice-synthesis-service.js';
import { interpretVoiceCommand, isAuthorizedIntent } from './voice-command-interpreter.js';
import { voiceRuntimeSupport } from './voice-permissions.js';
import { VoiceDiscovery } from './voice-discovery.js';
import { VOICE_RESPONSES } from './voice-responses.js';
import { VOICE_SUGGESTIONS } from './voice-command-registry.js';

const panel = document.querySelector('[data-voice-panel]');
if (panel) {
  const $ = (selector) => panel.querySelector(selector);
  const stateEl = $('[data-voice-state]');
  const stateText = $('[data-voice-state-text]');
  const transcript = $('[data-voice-transcript]');
  const interpreted = $('[data-voice-interpreted]');
  const caption = $('[data-voice-caption]');
  const startButton = $('[data-voice-start]');
  const stopButton = $('[data-voice-stop]');
  const repeatButton = $('[data-voice-repeat]');
  const stopSpeechButton = $('[data-voice-stop-speech]');
  const suggestions = $('[data-voice-suggestions]');
  const manualForm = $('[data-voice-manual-form]');
  const manualInput = $('[data-voice-manual-input]');
  const voiceSelect = $('[data-voice-select]');
  const voiceEnabled = $('[data-voice-enabled]');
  const rateInput = $('[data-voice-rate]');
  const rateOutput = $('[data-voice-rate-output]');
  const volumeInput = $('[data-voice-volume]');
  const volumeOutput = $('[data-voice-volume-output]');
  const discoveryButton = $('[data-discovery-start]');
  const discoveryStop = $('[data-discovery-stop]');
  const discoveryStatus = $('[data-discovery-status]');
  const support = voiceRuntimeSupport();
  let voiceActive = false;
  let teacherQuestionMode = false;
  let modelCatalog = [];
  let lastAnswer = '';
  let lastParsed = null;
  let pendingConfirmation = null;
  let commandChain = Promise.resolve();

  const synthesis = new VoiceSynthesisService({
    onCaption: (text) => { caption.textContent = text; lastAnswer = text; },
    onState: (state) => {
      if (state === 'speaking') { recognition?.pauseForSpeech(); setState('responding', 'Respondendo em voz e texto'); updateButtons(); }
      else if (state === 'spoken') { setState(voiceActive ? 'listening' : 'ready', voiceActive ? 'Escuta ativa' : 'Resposta concluída'); recognition?.resumeAfterSpeech(); updateButtons(); }
      else if (state === 'unavailable') setState(voiceActive ? 'listening' : 'ready', 'Síntese de voz indisponível; respostas exibidas em texto');
      else if (state === 'text-only') setState(voiceActive ? 'listening' : 'ready', 'Modo sem áudio · respostas em texto');
      else if (state === 'speech-error') setState('error', 'Não foi possível reproduzir o áudio; a legenda permanece disponível');
      else if (state === 'stopped') setState(voiceActive ? 'listening' : 'ready', voiceActive ? 'Escuta ativa' : 'Áudio interrompido');
      updateButtons();
    },
    onVoices: renderVoices,
  });

  const recognition = new VoiceRecognitionService({
    shouldRestart: () => voiceActive && panel.dataset.active === 'true',
    onState: (state) => {
      if (state === 'listening') setState('listening', 'Microfone ativo · escutando em português');
      else if (state === 'requesting') setState('requesting', 'Solicitando permissão do microfone');
      else if (state === 'restarting') setState('interpreting', 'Retomando a escuta');
      else if (state === 'stopped' && !voiceActive) setState('off', 'Microfone desligado');
    },
    onPartial: (text) => { if (text) { transcript.textContent = text; transcript.dataset.partial = 'true'; } },
    onFinal: ({ text, confidence }) => {
      transcript.textContent = text;
      transcript.dataset.partial = 'false';
      if (teacherQuestionMode) {
        const question = text.trim().slice(0, 1200);
        if (question) {
          setState('interpreting', 'Pergunta enviada ao Professor BIOVERSO');
          window.dispatchEvent(new CustomEvent('bioverso:teacher-question', { detail: { text: question } }));
        }
        return;
      }
      enqueueCommand(text, { source: 'voice', recognitionConfidence: confidence });
    },
    onError: handleRecognitionError,
  });

  const discovery = new VoiceDiscovery({
    onStep: (step, index) => {
      discoveryStatus.textContent = `${step.title} · etapa ${index + 1} de 5 — ${step.prompt}`;
      const previous = index > 0 ? lastAnswer : '';
      answer([previous, step.prompt].filter(Boolean).join(' '));
    },
    onComplete: () => {
      discoveryStatus.textContent = 'Roteiro concluído. Obrigado por explorar a célula! As respostas abertas não são avaliadas nesta fase.';
      answer(`${lastAnswer} Parabéns por concluir a exploração guiada. Você pode continuar investigando livremente.`);
    },
  });

  function setState(state, label) {
    stateEl.dataset.state = state;
    panel.dataset.listening = String(state === 'listening');
    stateText.textContent = label;
  }

  function updateButtons() {
    startButton.disabled = voiceActive || !support.recognition || !support.secureContext;
    stopButton.disabled = !voiceActive;
    stopSpeechButton.disabled = !('speechSynthesis' in window) || !window.speechSynthesis.speaking;
    repeatButton.disabled = !lastAnswer;
  }

  function renderVoices(voices = synthesis.refreshVoices()) {
    const previous = synthesis.settings.voiceURI;
    voiceSelect.replaceChildren();
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'Automática (português do navegador)';
    voiceSelect.append(defaultOption);
    voices.forEach((voice) => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      option.textContent = `${voice.name} · ${voice.lang}${voice.default ? ' · padrão' : ''}`;
      voiceSelect.append(option);
    });
    voiceSelect.value = voices.some((voice) => voice.voiceURI === previous) ? previous : '';
  }

  function answer(text, options = {}) {
    const message = String(text || '').trim();
    if (!message) return;
    caption.textContent = message;
    lastAnswer = message;
    updateButtons();
    synthesis.speak(message, options);
  }

  function publishTeacherVoiceState(active, message = '') {
    window.dispatchEvent(new CustomEvent('bioverso:teacher-voice-state', { detail: { active, message } }));
  }

  function startTeacherQuestionMode() {
    if (!support.secureContext) {
      publishTeacherVoiceState(false, 'O microfone exige HTTPS ou localhost; você ainda pode digitar sua pergunta.');
      return;
    }
    if (!support.recognition) {
      publishTeacherVoiceState(false, 'Reconhecimento de voz indisponível neste navegador; use a entrada digitada.');
      return;
    }
    teacherQuestionMode = true;
    voiceActive = true;
    panel.dataset.active = 'true';
    suggestions.hidden = false;
    updateButtons();
    publishTeacherVoiceState(true, 'Solicitando permissão do microfone. Fale uma pergunta sobre o laboratório; suas palavras serão enviadas como texto ao professor.');
    const started = recognition.start();
    if (!started.ok) {
      teacherQuestionMode = false;
      voiceActive = false;
      panel.dataset.active = 'false';
      updateButtons();
      publishTeacherVoiceState(false, 'Não foi possível iniciar o microfone. Você pode digitar a pergunta.');
    }
  }

  function stopTeacherQuestionMode() {
    teacherQuestionMode = false;
    voiceActive = false;
    panel.dataset.active = 'false';
    recognition.stop();
    setState('off', 'Microfone desligado');
    updateButtons();
    publishTeacherVoiceState(false, 'Microfone desligado. A conversa por texto continua disponível.');
  }

  window.addEventListener('bioverso:teacher-voice-toggle', (event) => {
    if (event.detail?.enabled === true) startTeacherQuestionMode();
    else stopTeacherQuestionMode();
  });

  window.addEventListener('bioverso:teacher-answer', (event) => {
    if (!teacherQuestionMode || typeof event.detail?.answer !== 'string') return;
    answer(event.detail.answer);
  });

  function handleRecognitionError(code) {
    const messages = {
      'not-allowed': VOICE_RESPONSES.permission,
      'service-not-allowed': VOICE_RESPONSES.permission,
      'audio-capture': 'Nenhum microfone disponível. Conecte ou autorize um microfone, ou use a entrada digitada.',
      network: VOICE_RESPONSES.network,
      'no-speech': VOICE_RESPONSES.noSpeech,
      'language-not-supported': 'O navegador não oferece reconhecimento em português brasileiro. Use a entrada digitada.',
      aborted: 'A escuta foi interrompida. Você pode ativá-la novamente quando quiser.',
    };
    if (code === 'no-speech') {
      setState('listening', 'Ainda não detectei fala · o microfone continua ativo');
      return;
    }
    if (['not-allowed', 'service-not-allowed', 'audio-capture', 'start-failed'].includes(code)) {
      voiceActive = false;
      teacherQuestionMode = false;
      panel.dataset.active = 'false';
      updateButtons();
      setState('error', 'Microfone indisponível');
      publishTeacherVoiceState(false, messages[code] || 'Microfone indisponível; use a entrada digitada.');
    }
    answer(messages[code] || `O reconhecimento foi interrompido (${code}). Você pode tentar novamente ou digitar o comando.`);
  }

  function describeStructure(id) {
    return modelCatalog.find((item) => item.id === id) || null;
  }

  function explanationFor(command, item) {
    if (command.question === 'no-nucleus') return 'As bactérias não possuem um núcleo delimitado por membrana. O cromossomo se organiza no nucleoide, uma região do citoplasma; por isso, são chamadas de procariontes.';
    if (command.question === 'universality' && item.id === 'flagellum') return 'Não. Nem toda bactéria possui flagelo. O próprio modelo apresenta o flagelo como traço variável; em bactérias que o possuem, ele pode contribuir para a locomoção.';
    if (command.question === 'damage' && item.id === 'plasma_membrane') return 'A membrana plasmática separa o citoplasma do ambiente e participa de trocas e funções metabólicas. Danos podem comprometer essa barreira e o equilíbrio celular; o efeito depende da extensão do dano.';
    const presence = /variável|específico|específica|quando presente|determinados/i.test(item.presence) ? ` No modelo, ${item.name.toLocaleLowerCase('pt-BR')} é apresentado como traço variável, não universal.` : '';
    return `${item.name}: ${item.description} Função: ${item.function}${presence ? ` A ficha do modelo marca a presença de ${item.name.toLocaleLowerCase('pt-BR')} como variável, não universal.` : ''}`;
  }

  function compareStructures(ids) {
    const [a, b] = ids.map(describeStructure);
    if (!a || !b) return null;
    if ([a.id, b.id].includes('cell_wall') && [a.id, b.id].includes('plasma_membrane')) return 'A parede celular fica externamente à membrana plasmática e contribui para a forma e a resistência mecânica. A membrana plasmática delimita o citoplasma e participa da permeabilidade seletiva, do transporte e do metabolismo. São camadas diferentes com funções complementares.';
    return `${a.name}: ${a.description} Localização: ${a.location.toLocaleLowerCase('pt-BR')}. Função: ${a.function} ${b.name}: ${b.description} Localização: ${b.location.toLocaleLowerCase('pt-BR')}. Função: ${b.function}`;
  }

  function commandLabel(command, item) {
    const name = item?.name || '';
    const map = {
      ROTATE_LEFT: 'Girar para a esquerda', ROTATE_RIGHT: 'Girar para a direita', ROTATE_UP: 'Girar para cima', ROTATE_DOWN: 'Girar para baixo',
      ZOOM_IN: 'Aproximar a câmera', ZOOM_OUT: 'Afastar a câmera', EXAMINE_STRUCTURE: `Observar ${name}`,
      EXPLAIN_STRUCTURE: `Explicar ${name}`, COMPARE_STRUCTURES: 'Comparar estruturas', ISOLATE_STRUCTURE: `Isolar ${name}`,
      HIDE_STRUCTURE: `Ocultar ${name}`, SHOW_STRUCTURE: `Exibir ${name}`, SEPARATE_STRUCTURE: `Separar visualmente ${name}`,
      REASSEMBLE_STRUCTURE: `Reunir ${name}`, TRANSPARENCY_STRUCTURE: `Ajustar transparência de ${name}`,
      UNKNOWN: 'Comando não identificado', CONFIRM: 'Confirmar ação pendente', CANCEL: 'Cancelar ação pendente',
      RESTORE_CELL: 'Reunir estruturas', DISASSEMBLE_CELL: 'Separar estruturas didaticamente', SHOW_CELL: 'Restaurar visualização da célula', RESTORE_MODEL: 'Restaurar modelo',
      RESET_VIEW: 'Restaurar câmera', RESET_ZOOM: 'Voltar ao tamanho original', SET_CAMERA_VIEW: `Mudar para visão ${command.view}`,
      UNDO_ACTION: 'Desfazer última ação', REDO_ACTION: 'Refazer ação',
    };
    return map[command.intent] || 'Comando autorizado';
  }

  function execute(command) {
    if (!isAuthorizedIntent(command.intent) && command.intent !== 'SET_CAMERA_VIEW') {
      setState('error', 'Comando fora da lista autorizada');
      answer('Esse comando não está autorizado para controlar o laboratório.');
      return false;
    }
    const interaction = window.bioversoInteraction;
    const model = window.bioverso3D;
    if (!interaction || !model?.getState?.()?.loaded) {
      setState('error', 'O modelo ainda não está pronto');
      answer('O modelo 3D ainda está carregando. Aguarde e tente novamente.');
      return false;
    }
    setState('executing', 'Executando comando no Interaction Manager');
    const origin = command.source === 'voice' ? 'fala' : command.source === 'suggestion' ? 'sugestão' : 'texto';
    interpreted.textContent = `${commandLabel(command, describeStructure(command.target))} · origem: ${origin}`;
    const target = command.target;
    const state = model.getState();
    if (command.intent === 'EXAMINE_STRUCTURE' || command.intent === 'EXPLAIN_STRUCTURE' || command.intent === 'ISOLATE_STRUCTURE' || command.intent === 'SEPARATE_STRUCTURE' || command.intent === 'HIDE_STRUCTURE' || command.intent === 'SHOW_STRUCTURE' || command.intent === 'REASSEMBLE_STRUCTURE' || command.intent === 'TRANSPARENCY_STRUCTURE') {
      const item = describeStructure(target);
      if (!item) { setState('unrecognized', 'Estrutura não reconhecida'); answer(VOICE_RESPONSES.noTarget); return false; }
      if (['EXAMINE_STRUCTURE', 'EXPLAIN_STRUCTURE', 'ISOLATE_STRUCTURE', 'SEPARATE_STRUCTURE', 'REASSEMBLE_STRUCTURE', 'TRANSPARENCY_STRUCTURE'].includes(command.intent) && state.visible?.[target] === false) interaction.dispatch('SHOW_ALL');
      if (command.intent === 'EXAMINE_STRUCTURE' || command.intent === 'EXPLAIN_STRUCTURE' || command.intent === 'ISOLATE_STRUCTURE' || command.intent === 'SEPARATE_STRUCTURE' || command.intent === 'REASSEMBLE_STRUCTURE' || command.intent === 'TRANSPARENCY_STRUCTURE') {
        const selected = interaction.dispatch('HIGHLIGHT_STRUCTURE', { structureId: target });
        if (!selected?.ok) { setState('unrecognized', `${item.name} não está visível no modelo`); answer(`Não consegui destacar ${item.name.toLocaleLowerCase('pt-BR')}. Exiba as estruturas e tente novamente.`); return false; }
      }
      let result = { ok: true };
      if (command.intent === 'EXAMINE_STRUCTURE') interaction.dispatch('FOCUS_STRUCTURE');
      else if (command.intent === 'EXPLAIN_STRUCTURE') { /* seleção real + explicação do catálogo local */ }
      else if (command.intent === 'ISOLATE_STRUCTURE') result = interaction.dispatch('ISOLATE_STRUCTURE', { structureId: target, mode: 'full' });
      else if (command.intent === 'HIDE_STRUCTURE') result = interaction.dispatch('HIDE_STRUCTURE', { structureId: target });
      else if (command.intent === 'SHOW_STRUCTURE') result = interaction.dispatch('SHOW_STRUCTURE', { structureId: target });
      else if (command.intent === 'SEPARATE_STRUCTURE') result = interaction.dispatch('EXPLODE_STRUCTURE', { structureId: target, amount: 75 });
      else if (command.intent === 'REASSEMBLE_STRUCTURE') result = interaction.dispatch('REASSEMBLE_STRUCTURE', { structureId: target });
      else if (command.intent === 'TRANSPARENCY_STRUCTURE') result = interaction.dispatch('SET_TRANSPARENCY', { structureId: target, opacity: 0.42 });
      if (!result?.ok) { setState('error', 'A ação não foi aplicada'); answer(`Não consegui realizar essa ação em ${item.name.toLocaleLowerCase('pt-BR')}.`); return false; }
      if (command.intent === 'EXPLAIN_STRUCTURE') answer(explanationFor(command, item));
      else if (command.intent === 'SEPARATE_STRUCTURE') answer(VOICE_RESPONSES.didacticSeparation);
      else {
        const messages = {
          EXAMINE_STRUCTURE: command.target === 'nucleoid' && /dna|material gen[eé]tico|cromossomo/i.test(command.rawText || '') ? 'O DNA cromossômico se organiza no nucleoide. Destaquei e aproximei essa região; o DNA não é tratado como um núcleo separado.' : `Aqui está ${item.name.toLocaleLowerCase('pt-BR')}; a estrutura foi destacada e aproximada.`,
          ISOLATE_STRUCTURE: `${item.name} está isolado para observação.`, HIDE_STRUCTURE: `${item.name} foi ocultado na visualização.`,
          SHOW_STRUCTURE: `${item.name} voltou a ser exibido.`, REASSEMBLE_STRUCTURE: `${item.name} voltou à posição de referência.`,
          TRANSPARENCY_STRUCTURE: `${item.name} está com transparência ajustada para facilitar a observação.`,
        };
        answer(messages[command.intent] || 'A ação foi executada.');
      }
      return true;
    }
    let result;
    switch (command.intent) {
      case 'ROTATE_LEFT': case 'ROTATE_RIGHT': case 'ROTATE_UP': case 'ROTATE_DOWN':
        result = interaction.dispatch(command.intent, { intensity: command.degrees ? command.degrees * Math.PI / 180 : 0.45 });
        break;
      case 'ZOOM_IN': case 'ZOOM_OUT': result = interaction.dispatch(command.intent); break;
      case 'SHOW_CELL': case 'RESTORE_MODEL': result = interaction.dispatch('RESTORE_MODEL'); break;
      case 'RESTORE_CELL': result = interaction.dispatch('REASSEMBLE_ALL'); break;
      case 'DISASSEMBLE_CELL': result = interaction.dispatch('EXPLODE_ALL', { amount: 70 }); break;
      case 'RESET_VIEW': result = interaction.dispatch('RESET_CAMERA'); break;
      case 'RESET_ZOOM': result = interaction.dispatch('RESET_ZOOM'); break;
      case 'SET_CAMERA_VIEW': result = interaction.dispatch('SET_CAMERA_VIEW', { view: command.view }); break;
      case 'UNDO_ACTION': case 'REDO_ACTION': result = interaction.dispatch(command.intent); break;
      case 'COMPARE_STRUCTURES': {
        const copy = compareStructures(command.targets || []);
        if (!copy) { answer(VOICE_RESPONSES.noTarget); return false; }
        interaction.dispatch('HIGHLIGHT_STRUCTURE', { structureId: command.targets[0] });
        answer(copy); return true;
      }
      default: result = { ok: false };
    }
    if (!result?.ok) { setState('error', 'Não foi possível executar'); answer('Não foi possível executar esse comando agora. O modelo pode ainda estar carregando.'); return false; }
    const messages = {
      ROTATE_LEFT: 'Girando a célula para a esquerda.', ROTATE_RIGHT: 'Girando a célula para a direita.',
      ROTATE_UP: 'A perspectiva foi girada para cima.', ROTATE_DOWN: 'A perspectiva foi girada para baixo.',
      ZOOM_IN: 'Aproximando a célula.', ZOOM_OUT: 'Afastando a célula.',
      SHOW_CELL: 'A célula foi restaurada para a visualização inicial.', RESTORE_MODEL: 'Modelo restaurado: visualização, estruturas e câmera voltaram ao estado de referência.',
      RESTORE_CELL: 'As estruturas foram reorganizadas. A representação é didática.', DISASSEMBLE_CELL: 'As estruturas foram separadas visualmente para estudo; isso não representa um processo celular natural.', RESET_VIEW: 'A câmera voltou à perspectiva geral.',
      RESET_ZOOM: 'A aproximação voltou ao tamanho original sem alterar as outras estruturas.',
      SET_CAMERA_VIEW: `Perspectiva ${command.view} selecionada.`, UNDO_ACTION: 'A última ação foi desfeita.', REDO_ACTION: 'A ação foi refeita.',
    };
    answer(messages[command.intent] || 'Comando executado.');
    return true;
  }

  async function waitUntilHandsIdle(timeout = 2100) {
    const started = Date.now();
    while (window.bioversoInteraction?.isGestureActive?.()) {
      if (Date.now() - started >= timeout) return false;
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
    return true;
  }

  function enqueueCommand(text, options = {}) {
    commandChain = commandChain.catch(() => {}).then(() => processCommand(text, options));
    return commandChain;
  }

  async function processCommand(text, { source = 'typed', recognitionConfidence = null } = {}) {
    if (!text.trim()) return;
    setState('interpreting', 'Interpretando a intenção e validando parâmetros');
    const command = interpretVoiceCommand(text);
    lastParsed = command;
    command.source = source;
    const origin = source === 'voice' ? 'fala' : source === 'suggestion' ? 'sugestão' : 'texto';
    interpreted.textContent = `${commandLabel(command, describeStructure(command.target))} · origem: ${origin}`;
    if (pendingConfirmation) {
      if (command.intent === 'CONFIRM') {
        const pending = pendingConfirmation; pendingConfirmation = null;
        const idle = await waitUntilHandsIdle();
        if (!idle) { setState('interpreting', 'Aguardando o término do gesto'); answer(VOICE_RESPONSES.gestureBusy); return; }
        execute(pending);
        return;
      }
      if (command.intent === 'CANCEL') {
        pendingConfirmation = null; setState('ready', 'Comando cancelado'); answer('Certo. Não alterei o modelo.'); return;
      }
      answer('Há uma ação aguardando confirmação. Diga confirmar ou cancelar.'); return;
    }
    if (command.intent === 'CONFIRM' || command.intent === 'CANCEL') {
      answer(command.intent === 'CONFIRM' ? 'Não há ação pendente para confirmar.' : 'Não há ação pendente para cancelar.'); return;
    }
    if (!isAuthorizedIntent(command.intent) && command.intent !== 'SET_CAMERA_VIEW') {
      setState('unrecognized', command.reason?.startsWith('ambiguous') ? 'Pedido ambíguo · esclarecimento necessário' : 'Comando não compreendido');
      const clarification = command.reason === 'ambiguous-target' ? 'Você mencionou mais de uma estrutura. Diga qual quer observar ou peça uma comparação.' : command.reason === 'ambiguous-action' ? 'Com esse termo, não sei se você quer afastar a câmera ou separar a estrutura. Reformule o comando.' : command.reason === 'missing-action' ? VOICE_RESPONSES.missingAction : VOICE_RESPONSES.unknown;
      answer(clarification);
      return;
    }
    if (command.reason === 'missing-action') { setState('unrecognized', 'Ação não identificada'); answer(VOICE_RESPONSES.missingAction); return; }
    if (recognitionConfidence !== null && recognitionConfidence >= 0 && recognitionConfidence < 0.42) {
      pendingConfirmation = command;
      window.setTimeout(() => { if (pendingConfirmation === command) { pendingConfirmation = null; setState('ready', 'Confirmação expirou · nenhuma ação foi executada'); } }, 20000);
      setState('unrecognized', 'Confirmação necessária');
      answer(`${VOICE_RESPONSES.uncertain} Interpretei: ${commandLabel(command, describeStructure(command.target))}.`);
      return;
    }
    const idle = await waitUntilHandsIdle();
    if (!idle) {
      setState('interpreting', 'Aguardando o término do gesto');
      interpreted.textContent = `${commandLabel(command, describeStructure(command.target))} · aguardando as mãos`;
      answer(VOICE_RESPONSES.gestureBusy);
      return;
    }
    const executed = execute(command);
    if (!executed) return;
    const step = discovery.current();
    const discoveryMatch = Boolean(step?.accepts.includes(command.intent)
      && (discovery.index !== 2 || (command.targets || []).includes('cell_wall') && (command.targets || []).includes('plasma_membrane'))
      && (discovery.index !== 3 || command.target === 'cell_wall')
      && (discovery.index !== 4 || command.target === 'plasma_membrane'));
    if (discoveryMatch) discovery.advance(command.intent);
  }

  function renderSuggestions() {
    suggestions.replaceChildren();
    VOICE_SUGGESTIONS.forEach((phrase) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'voice-suggestion'; button.textContent = phrase;
      button.addEventListener('click', () => { transcript.textContent = phrase; enqueueCommand(phrase, { source: 'suggestion' }); });
      suggestions.append(button);
    });
  }

  startButton.addEventListener('click', () => {
    if (!support.secureContext) { setState('error', 'Contexto inseguro'); answer('O navegador só permite reconhecimento de voz por HTTPS ou localhost. Use a entrada digitada nesta cópia local.'); return; }
    if (!support.recognition) { setState('error', 'Reconhecimento não compatível'); answer(VOICE_RESPONSES.unsupported); return; }
    voiceActive = true;
    panel.dataset.active = 'true';
    suggestions.hidden = false;
    updateButtons();
    interpreted.textContent = 'Aguardando um comando da lista autorizada';
    const started = recognition.start();
    if (!started.ok) { voiceActive = false; updateButtons(); }
  });
  stopButton.addEventListener('click', () => {
    voiceActive = false; teacherQuestionMode = false; panel.dataset.active = 'false'; recognition.stop();
    setState('off', 'Microfone desligado'); updateButtons(); publishTeacherVoiceState(false, 'Microfone desligado. A conversa por texto continua disponível.');
    answer('Microfone desligado. Você pode continuar usando o laboratório por toque, teclado ou entrada digitada.');
  });
  repeatButton.addEventListener('click', () => synthesis.repeat());
  stopSpeechButton.addEventListener('click', () => synthesis.stop());
  voiceEnabled.checked = synthesis.settings.enabled;
  rateInput.value = String(synthesis.settings.rate); rateOutput.value = `${Number(synthesis.settings.rate).toFixed(2)}×`;
  volumeInput.value = String(Math.round(synthesis.settings.volume * 100)); volumeOutput.value = `${Math.round(synthesis.settings.volume * 100)}%`;
  voiceSelect.value = synthesis.settings.voiceURI;
  voiceEnabled.addEventListener('change', () => { synthesis.configure({ enabled: voiceEnabled.checked }); if (!voiceEnabled.checked) synthesis.stop(); });
  voiceSelect.addEventListener('change', () => synthesis.configure({ voiceURI: voiceSelect.value }));
  rateInput.addEventListener('input', () => { rateOutput.value = `${Number(rateInput.value).toFixed(2)}×`; synthesis.configure({ rate: rateInput.value }); });
  volumeInput.addEventListener('input', () => { volumeOutput.value = `${volumeInput.value}%`; synthesis.configure({ volume: Number(volumeInput.value) / 100 }); });
  manualForm.addEventListener('submit', (event) => {
    event.preventDefault(); const text = manualInput.value.trim(); if (!text) return;
    transcript.textContent = text; manualInput.value = ''; enqueueCommand(text, { source: 'typed' });
  });
  discoveryButton.addEventListener('click', () => { discovery.start(); discoveryStop.disabled = false; });
  discoveryStop.addEventListener('click', () => { discovery.cancel(); discoveryStatus.textContent = 'Roteiro pausado. Você pode retomá-lo quando quiser.'; discoveryStop.disabled = true; });
  document.querySelectorAll('[data-open-voice]').forEach((link) => link.addEventListener('click', () => document.querySelector('[data-mode="voz"]')?.click()));
  document.querySelectorAll('[data-mode]').forEach((tab) => tab.addEventListener('click', () => {
    const active = tab.dataset.mode === 'voz';
    const handsWithVoice = tab.dataset.mode === 'maos' && voiceActive;
    const arWithVoice = tab.dataset.mode === 'ar' && voiceActive;
    panel.hidden = !(active || handsWithVoice || arWithVoice);
    panel.dataset.active = String(voiceActive && (active || handsWithVoice || arWithVoice));
    if (active) {
      suggestions.hidden = false;
      document.querySelector('[data-status-title]').textContent = 'BIOVERSO Voice Control';
      document.querySelector('[data-status-badge]').textContent = 'FASE 6 · EM TESTES';
      document.querySelector('[data-status-text]').textContent = 'Comandos por voz com frases sugeridas e alternativa digitada. Ative o microfone explicitamente; depois, selecione “Com as mãos” para usar os dois controles ao mesmo tempo.';
    } else if (handsWithVoice) {
      document.querySelector('[data-status-title]').textContent = 'Exploração com mãos e voz';
      document.querySelector('[data-status-badge]').textContent = 'FASES 5+6 · EM TESTES';
      document.querySelector('[data-status-text]').textContent = 'Os dois controles estão ativos no mesmo modelo 3D. Comandos de voz aguardam o fim do gesto antes de alterar a câmera.';
    } else if (arWithVoice) {
      document.querySelector('[data-status-title]').textContent = 'Realidade aumentada e voz';
      document.querySelector('[data-status-badge]').textContent = 'FASES 6+7 · EM TESTES';
      document.querySelector('[data-status-text]').textContent = 'A escuta e as respostas podem continuar durante AR, conforme o suporte do navegador e do aparelho. O mesmo Interaction Manager controla o modelo.';
    } else if (voiceActive) {
      voiceActive = false; teacherQuestionMode = false; panel.dataset.active = 'false'; recognition.stop(); setState('off', 'Microfone desligado'); updateButtons(); publishTeacherVoiceState(false, 'Microfone desligado ao trocar de modalidade.');
    }
  }));
  document.querySelectorAll('.listen-button').forEach((button) => {
    button.disabled = false;
    button.removeAttribute('aria-label');
    button.addEventListener('click', () => {
      const selectedId = window.bioverso3D?.getState?.()?.selectedId;
      const item = describeStructure(selectedId);
      if (item) answer(explanationFor({ intent: 'EXPLAIN_STRUCTURE' }, item));
      else answer('Selecione uma estrutura no painel ou diga qual você quer explorar.');
    });
  });

  renderSuggestions();
  renderVoices();
  fetch(new URL('./prokaryotic-cell.json', import.meta.url)).then((response) => response.json()).then((data) => { modelCatalog = data.structures || []; }).catch(() => { modelCatalog = []; });
  if (!support.recognition) {
    startButton.disabled = true;
    setState('ready', 'Reconhecimento de fala indisponível neste navegador; use a entrada digitada');
    interpreted.textContent = 'Alternativa digitada disponível; o microfone não será simulado.';
  } else if (!support.secureContext) {
    startButton.disabled = true;
    setState('ready', 'Para o microfone, abra por HTTPS ou localhost; entrada digitada disponível');
  } else {
    setState('off', 'Microfone desligado · aguardando sua autorização explícita');
  }
  updateButtons();
  window.addEventListener('pagehide', () => { voiceActive = false; recognition.stop(); synthesis.stop(false); });
}
