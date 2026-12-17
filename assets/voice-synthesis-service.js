const DEFAULTS = Object.freeze({ enabled: true, rate: 1, volume: 0.9, voiceURI: '' });
const STORAGE_KEY = 'bioverso.voice.settings.v1';

export class VoiceSynthesisService {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.engine = 'speechSynthesis' in window ? window.speechSynthesis : null;
    this.settings = this.readSettings();
    this.lastText = '';
    this.voices = [];
    this.activeUtterance = null;
    this.refreshVoices();
    if (this.engine) this.engine.addEventListener?.('voiceschanged', () => { this.refreshVoices(); this.handlers.onVoices?.(this.voices); });
  }

  readSettings() {
    try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') }; }
    catch { return { ...DEFAULTS }; }
  }

  save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings)); } catch {}
  }

  refreshVoices() {
    this.voices = this.engine?.getVoices?.() || [];
    return this.voices;
  }

  configure(update = {}) {
    this.settings = {
      ...this.settings,
      ...update,
      rate: Math.max(0.7, Math.min(1.25, Number(update.rate ?? this.settings.rate))),
      volume: Math.max(0, Math.min(1, Number(update.volume ?? this.settings.volume))),
    };
    this.save();
  }

  speak(text, { repeat = false } = {}) {
    const message = String(text || '').trim();
    if (!message) return false;
    this.lastText = message;
    this.handlers.onCaption?.(message);
    if (!this.settings.enabled || !this.engine || typeof SpeechSynthesisUtterance === 'undefined') {
      this.handlers.onState?.(this.settings.enabled ? 'unavailable' : 'text-only');
      return false;
    }
    this.stop(false);
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = 'pt-BR';
    utterance.rate = this.settings.rate;
    utterance.volume = this.settings.volume;
    const available = this.refreshVoices();
    const selected = available.find((voice) => voice.voiceURI === this.settings.voiceURI)
      || available.find((voice) => /^pt-BR$/i.test(voice.lang))
      || available.find((voice) => /^pt/i.test(voice.lang));
    if (selected) utterance.voice = selected;
    utterance.onstart = () => this.handlers.onState?.('speaking');
    utterance.onend = () => { if (this.activeUtterance === utterance) this.activeUtterance = null; this.handlers.onState?.('spoken'); };
    utterance.onerror = () => { if (this.activeUtterance === utterance) this.activeUtterance = null; this.handlers.onState?.('speech-error'); };
    this.activeUtterance = utterance;
    this.engine.speak(utterance);
    return true;
  }

  repeat() { return this.lastText ? this.speak(this.lastText, { repeat: true }) : false; }

  stop(notify = true) {
    if (this.engine?.speaking || this.engine?.pending) this.engine.cancel();
    this.activeUtterance = null;
    if (notify) this.handlers.onState?.('stopped');
  }
}
