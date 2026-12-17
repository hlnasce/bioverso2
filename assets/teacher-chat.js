import { askTeacher, checkTeacherService, createLabContext, createTeacherChatRequest } from './teacher-chat-core.mjs';

const form = document.querySelector('[data-chat-form]');
if (form) {
  const log = document.querySelector('[data-chat-log]');
  const welcome = document.querySelector('[data-chat-welcome]');
  const input = document.querySelector('[data-chat-input]');
  const sendButton = document.querySelector('[data-chat-send]');
  const clearButton = document.querySelector('[data-chat-clear]');
  const status = document.querySelector('[data-chat-status]');
  const connection = document.querySelector('[data-chat-connection]');
  const connectionText = document.querySelector('[data-chat-connection-text]');
  const contextStatus = document.querySelector('[data-chat-context]');
  const mode = document.querySelector('[data-chat-mode]');
  const level = document.querySelector('[data-chat-level]');
  const voiceToggle = document.querySelector('[data-chat-voice-toggle]');
  const voiceStatus = document.querySelector('[data-chat-voice-status]');
  const history = [];
  let busy = false;
  let catalog = [];
  let previousContextLabel = '';

  function setConnection(state, text) {
    connection.dataset.state = state;
    connectionText.textContent = text;
  }

  function getLabContext() {
    const state = globalThis.bioverso3D?.getState?.() || null;
    const recentLabels = globalThis.bioversoInteraction?.getHistory?.()?.recent || [];
    return createLabContext({ state, recentLabels, catalog });
  }

  function refreshContextLabel() {
    if (!contextStatus) return;
    const context = getLabContext();
    const selected = catalog.find((item) => item.id === context.selectedStructureId)?.name;
    const modeText = context.arActive ? 'AR ativa' : 'visualização 3D';
    const actionCount = context.recentActions.length;
    const label = `Contexto enviado ao professor: ${selected ? `${selected} selecionado` : 'nenhuma estrutura selecionada'} · ${modeText} · ${actionCount} ação(ões) recente(s).`;
    if (label !== previousContextLabel) {
      contextStatus.textContent = label;
      previousContextLabel = label;
    }
  }

  function addMessage(role, text) {
    const article = document.createElement('article');
    article.className = `teacher-chat-message teacher-chat-message-${role}`;
    const label = document.createElement('span');
    label.className = 'teacher-chat-message-label';
    label.textContent = role === 'user' ? 'VOCÊ' : 'PROFESSOR BIOVERSO · RESPOSTA DE IA';
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    article.append(label, paragraph);
    log.append(article);
    log.scrollTop = log.scrollHeight;
    return article;
  }

  async function loadCatalog() {
    try {
      const response = await fetch(new URL('./prokaryotic-cell.json', import.meta.url), { credentials: 'same-origin', cache: 'no-store' });
      if (!response.ok) return;
      const data = await response.json();
      if (Array.isArray(data?.structures)) catalog = data.structures.filter((item) => typeof item.id === 'string' && typeof item.name === 'string');
    } catch { /* O servidor valida IDs; sem catálogo, a UI ainda informa o estado básico. */ }
    refreshContextLabel();
  }

  async function refreshHealth() {
    try {
      const result = await checkTeacherService();
      if (!result.available) setConnection('off', 'Serviço local indisponível');
      else if (!result.configured) setConnection('warn', 'Servidor ativo; modelo não configurado');
      else setConnection('on', 'Servidor BIOVERSO local acessível · Ollama será verificado ao enviar');
    } catch {
      setConnection('off', 'Inicie o servidor local para conversar');
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    const message = input.value.trim();
    if (!message) { input.focus(); return; }
    let request;
    try {
      refreshContextLabel();
      request = createTeacherChatRequest({ message, history, mode: mode.value, level: level.value, context: getLabContext() });
    } catch (error) {
      status.textContent = error.message;
      return;
    }

    busy = true;
    sendButton.disabled = true;
    clearButton.disabled = true;
    input.disabled = true;
    status.textContent = 'O modelo local está preparando uma resposta… A primeira pode demorar enquanto carrega.';
    if (welcome) welcome.hidden = true;
    addMessage('user', message);
    input.value = '';
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 120_000);
    try {
      const result = await askTeacher(request, globalThis.fetch.bind(globalThis), controller.signal);
      addMessage('assistant', result.answer);
      window.dispatchEvent(new CustomEvent('bioverso:teacher-answer', { detail: { answer: result.answer } }));
      history.push({ role: 'user', content: message }, { role: 'assistant', content: result.answer });
      if (history.length > 6) history.splice(0, history.length - 6);
      status.textContent = `Resposta recebida · modo ${mode.options[mode.selectedIndex].text} · nível ${level.options[level.selectedIndex].text}.`;
      setConnection('on', 'Resposta recebida do serviço local');
    } catch (error) {
      status.textContent = error.message || 'Não foi possível obter uma resposta.';
      setConnection('off', 'Verifique o serviço local e o Ollama');
    } finally {
      window.clearTimeout(timeoutId);
      busy = false;
      sendButton.disabled = false;
      clearButton.disabled = false;
      input.disabled = false;
      input.focus();
      refreshContextLabel();
    }
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  document.querySelectorAll('[data-chat-suggestion]').forEach((button) => button.addEventListener('click', () => {
    input.value = button.dataset.chatSuggestion || '';
    input.focus();
  }));

  clearButton.addEventListener('click', () => {
    if (busy) return;
    history.length = 0;
    log.replaceChildren(welcome);
    if (welcome) welcome.hidden = false;
    status.textContent = 'Conversa limpa. O histórico temporário foi apagado desta página.';
    input.focus();
  });

  voiceToggle?.addEventListener('click', () => {
    const enabled = voiceToggle.getAttribute('aria-pressed') !== 'true';
    window.dispatchEvent(new CustomEvent('bioverso:teacher-voice-toggle', { detail: { enabled } }));
  });

  window.addEventListener('bioverso:teacher-voice-state', (event) => {
    const active = event.detail?.active === true;
    if (voiceToggle) {
      voiceToggle.setAttribute('aria-pressed', String(active));
      voiceToggle.textContent = active ? 'Desativar microfone' : 'Usar microfone para perguntar';
    }
    if (voiceStatus) voiceStatus.textContent = event.detail?.message || (active ? 'Microfone ativo para perguntas ao professor.' : 'Microfone desligado.');
  });

  window.addEventListener('bioverso:teacher-question', (event) => {
    const message = typeof event.detail?.text === 'string' ? event.detail.text.trim().slice(0, 1200) : '';
    if (!message) return;
    if (busy) { status.textContent = 'Aguarde a resposta atual antes de fazer outra pergunta por voz.'; return; }
    input.value = message;
    form.requestSubmit();
  });

  void loadCatalog();
  refreshContextLabel();
  window.setInterval(refreshContextLabel, 750);
  refreshHealth();
}
