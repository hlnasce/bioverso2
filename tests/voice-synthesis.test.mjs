import assert from 'node:assert/strict';
import { VoiceSynthesisService } from '../assets/voice-synthesis-service.js';

const saved = new Map();
const spoken = [];
const cancelled = [];
const voices = [{ name: 'Português Brasil', lang: 'pt-BR', voiceURI: 'pt-br-1', default: true }];
const engine = {
  speaking: false, pending: false,
  getVoices: () => voices,
  addEventListener: () => {},
  speak(utterance) { spoken.push(utterance); this.speaking = true; utterance.onstart?.(); },
  cancel() { cancelled.push(true); this.speaking = false; this.pending = false; },
};
globalThis.window = { speechSynthesis: engine };
globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
globalThis.localStorage = { getItem: (key) => saved.get(key) || null, setItem: (key, value) => saved.set(key, value) };
const captions = [];
const states = [];
const service = new VoiceSynthesisService({ onCaption: (text) => captions.push(text), onState: (state) => states.push(state) });
service.configure({ voiceURI: 'pt-br-1', rate: 1.1, volume: .65 });
assert.equal(service.speak('Olá, estudante!'), true);
assert.equal(spoken[0].lang, 'pt-BR');
assert.equal(spoken[0].voice.voiceURI, 'pt-br-1');
assert.equal(spoken[0].rate, 1.1);
assert.equal(spoken[0].volume, .65);
assert.equal(captions.at(-1), 'Olá, estudante!');
service.repeat();
assert.equal(spoken.at(-1).text, 'Olá, estudante!');
service.stop();
assert.ok(cancelled.length >= 2);
assert.ok(saved.has('bioverso.voice.settings.v1'));
console.log('Síntese simulada: pt-BR, seleção de voz, velocidade, volume, legenda, repetição e cancelamento passaram.');
