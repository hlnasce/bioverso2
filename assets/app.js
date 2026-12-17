(() => {
  const menuButton = document.querySelector('.mobile-menu-button');
  const nav = document.querySelector('#main-nav');
  const modalBackdrop = document.querySelector('.modal-backdrop');
  const modalTitle = document.querySelector('[data-modal-title]');
  const modalCopy = document.querySelector('[data-modal-copy]');
  const modalEyebrow = document.querySelector('[data-modal-eyebrow]');
  const toast = document.querySelector('.toast-message');
  const toastCopy = toast.querySelector('span');
  let priorFocus = null;
  let toastTimer = 0;

  const modalContent = {
    help: {
      eyebrow: 'GUIA RÁPIDO',
      title: 'Explore o modelo celular em 3D.',
      copy: 'Arraste o modelo para girar, use a roda ou os controles para aproximar e selecione uma estrutura para ler sua função. Gestos, voz e AR só solicitam câmera/microfone após ação explícita. AR WebXR depende de HTTPS, browser, dispositivo e suporte real a hit-test; o visualizador alternativo não sincroniza as manipulações científicas.',
    },
    about: {
      eyebrow: 'SOBRE O PROJETO',
      title: 'Explore a vida em outra escala.',
      copy: 'BIOVERSO é um laboratório educacional de Biologia que combina exploração 3D, gestos, comandos de voz e uma modalidade WebXR AR em testes. O professor virtual com IA permanece planejado para a Fase 8.',
    },
  };

  function showToast(message) {
    toastCopy.textContent = message;
    toast.hidden = false;
    toast.style.display = 'flex';
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.hidden = true;
      toast.style.display = 'none';
    }, 4300);
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    modalBackdrop.style.display = 'none';
    if (priorFocus && typeof priorFocus.focus === 'function') priorFocus.focus();
  }

  function openModal(kind, trigger) {
    const content = modalContent[kind] || modalContent.help;
    priorFocus = trigger || document.activeElement;
    modalEyebrow.textContent = content.eyebrow;
    modalTitle.textContent = content.title;
    modalCopy.textContent = content.copy;
    modalBackdrop.hidden = false;
    modalBackdrop.style.display = 'grid';
    modalBackdrop.querySelector('.modal-close').focus();
  }

  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Abrir navegação' : 'Fechar navegação');
    menuButton.innerHTML = isOpen
      ? '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
      : '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>';
    nav.classList.toggle('nav-open', !isOpen);
  });

  nav.querySelectorAll('a[href^="#"]').forEach((link) => link.addEventListener('click', () => {
    nav.classList.remove('nav-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir navegação');
    menuButton.innerHTML = '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
  }));

  document.querySelectorAll('[data-modal]').forEach((trigger) => trigger.addEventListener('click', () => openModal(trigger.dataset.modal, trigger)));
  modalBackdrop.querySelectorAll('.modal-close,[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalBackdrop.querySelector('[data-modal-link]').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('mousedown', (event) => { if (event.target === modalBackdrop) closeModal(); });
  modalBackdrop.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = [...modalBackdrop.querySelectorAll('button:not([disabled]),a[href]')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !modalBackdrop.hidden) closeModal(); });

  document.querySelectorAll('[data-unavailable]').forEach((button) => button.addEventListener('click', () => {
    showToast(`${button.dataset.unavailable}: interface visual em desenvolvimento. Nenhum recurso foi ativado.`);
  }));
  toast.querySelector('button').addEventListener('click', () => {
    window.clearTimeout(toastTimer);
    toast.hidden = true;
    toast.style.display = 'none';
  });

  const structures = {
    nucleoide: { title: 'Nucleoide', text: 'Região do citoplasma onde se concentra o cromossomo bacteriano. Não é delimitada por membrana nuclear.' },
    ribossomos: { title: 'Ribossomos', text: 'Complexos de RNA e proteínas que participam da produção de proteínas a partir da informação genética.' },
    membrana: { title: 'Membrana plasmática', text: 'Envolve o citoplasma e participa do controle de trocas entre a célula e o ambiente.' },
    parede: { title: 'Parede celular', text: 'Estrutura externa à membrana presente na maioria das bactérias; composição e características variam.' },
  };
  document.querySelectorAll('[data-structure]').forEach((button) => button.addEventListener('click', () => {
    document.querySelectorAll('[data-structure]').forEach((row) => {
      const active = row === button;
      row.classList.toggle('structure-row-active', active);
      row.setAttribute('aria-pressed', String(active));
    });
    const item = structures[button.dataset.structure];
    document.querySelector('.structure-detail h4').textContent = item.title;
    document.querySelector('.structure-detail p').textContent = item.text;
  }));

  const modeCopy = {
    toque: { title: 'Exploração 3D', badge: 'ATIVO', text: 'Arraste no modelo para girar; use a roda do mouse, pinça de toque ou os botões para aproximar. Selecione estruturas na cena ou no guia para ler o conteúdo científico.' },
    maos: { title: 'Explorar com as mãos', badge: 'EM TESTES · FASE 5', text: 'Os quatro gestos iniciais estão disponíveis em testes. Ative a câmera manualmente no painel; controles por mouse e toque continuam disponíveis.' },
    voz: { title: 'BIOVERSO Voice Control', badge: 'FASE 6 · EM TESTES', text: 'Comandos por voz em português, frases sugeridas, alternativa digitada e respostas científicas cadastradas. O microfone permanece desligado até sua ativação explícita.' },
    ar: { title: 'Realidade aumentada', badge: 'FASE 7 · EM TESTES', text: 'Verifique a compatibilidade e inicie WebXR AR explicitamente. O hit-test precisa encontrar uma superfície real; se não houver suporte, o laboratório 3D permanece disponível.' },
  };
  const statusIcon = document.querySelector('.status-icon');
  document.querySelectorAll('[data-mode]').forEach((tab) => tab.addEventListener('click', () => {
    document.querySelectorAll('[data-mode]').forEach((item) => {
      const active = item === tab;
      item.classList.toggle('mode-tab-active', active);
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
    });
    const mode = modeCopy[tab.dataset.mode];
    statusIcon.replaceChildren(tab.querySelector('svg').cloneNode(true));
    document.querySelector('[data-status-title]').textContent = mode.title;
    document.querySelector('[data-status-badge]').textContent = mode.badge;
    document.querySelector('[data-status-text]').textContent = mode.text;
  }));

  const panel = document.querySelector('.structure-panel');
  const collapse = panel.querySelector('.panel-collapse');
  const panelContent = panel.querySelector('.panel-content');
  const collapsedCopy = panel.querySelector('.collapsed-copy');
  collapse.addEventListener('click', () => {
    const isOpen = collapse.getAttribute('aria-expanded') === 'true';
    collapse.setAttribute('aria-expanded', String(!isOpen));
    collapse.setAttribute('aria-label', isOpen ? 'Expandir painel' : 'Recolher painel');
    panel.classList.toggle('panel-collapsed', isOpen);
    panelContent.hidden = isOpen;
    collapsedCopy.hidden = !isOpen;
  });

  document.querySelector('[data-fullscreen]').addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      showToast('Tela cheia não está disponível neste navegador.');
    }
  });
})();