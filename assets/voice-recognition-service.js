export class VoiceRecognitionService {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.Recognition = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    this.recognition = null;
    this.active = false;
    this.restartTimer = 0;
    this.stoppingByRequest = false;
    this.suspendedForSpeech = false;
  }

  get supported() { return Boolean(this.Recognition); }

  start() {
    if (!this.supported) return { ok: false, reason: 'unsupported' };
    if (this.active) return { ok: true, alreadyActive: true };
    this.stoppingByRequest = false;
    this.suspendedForSpeech = false;
    try {
      const recognition = new this.Recognition();
      this.recognition = recognition;
      recognition.lang = 'pt-BR';
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.maxAlternatives = 3;
      recognition.onstart = () => { if (this.recognition !== recognition) return; this.active = true; this.handlers.onState?.('listening'); };
      recognition.onresult = (event) => {
        if (this.recognition !== recognition) return;
        let partial = '';
        for (let index = event.resultIndex; index < event.results.length; index++) {
          const result = event.results[index];
          const text = result[0]?.transcript?.trim() || '';
          const rawConfidence = result[0]?.confidence;
          const confidence = Number.isFinite(rawConfidence) ? Number(rawConfidence) : null;
          if (result.isFinal && text) this.handlers.onFinal?.({ text, confidence });
          else partial += `${text} `;
        }
        this.handlers.onPartial?.(partial.trim());
      };
      recognition.onerror = (event) => {
        if (this.recognition !== recognition) return;
        const code = event.error || 'unknown';
        if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(code)) {
          this.active = false;
          this.stoppingByRequest = true;
        }
        this.handlers.onError?.(code);
      };
      recognition.onend = () => {
        if (this.recognition !== recognition) return;
        this.active = false;
        if (this.stoppingByRequest || this.suspendedForSpeech) { this.handlers.onState?.(this.suspendedForSpeech ? 'suspended' : 'stopped'); return; }
        this.handlers.onState?.('restarting');
        if (this.handlers.shouldRestart?.() !== false) {
          window.clearTimeout(this.restartTimer);
          this.restartTimer = window.setTimeout(() => {
            if (this.recognition === recognition && !this.stoppingByRequest && this.handlers.shouldRestart?.() !== false) {
              try { recognition.start(); } catch { this.handlers.onState?.('interrupted'); }
            }
          }, 320);
        }
      };
      recognition.start();
      this.handlers.onState?.('requesting');
      return { ok: true };
    } catch (error) {
      this.handlers.onError?.(error?.name === 'NotAllowedError' ? 'not-allowed' : 'start-failed');
      return { ok: false, reason: error?.name || 'start-failed' };
    }
  }

  stop() {
    this.stoppingByRequest = true;
    this.active = false;
    window.clearTimeout(this.restartTimer);
    try { this.recognition?.stop(); } catch {}
    this.handlers.onState?.('stopped');
  }

  pauseForSpeech() {
    if (!this.active) return;
    this.suspendedForSpeech = true;
    this.stoppingByRequest = true;
    try { this.recognition?.stop(); } catch {}
  }

  resumeAfterSpeech() {
    if (this.handlers.shouldRestart?.() === false) return;
    this.suspendedForSpeech = false;
    this.stoppingByRequest = false;
    window.clearTimeout(this.restartTimer);
    this.restartTimer = window.setTimeout(() => {
      if (this.handlers.shouldRestart?.() !== false) this.start();
    }, 480);
  }
}
