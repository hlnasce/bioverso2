import assert from 'node:assert/strict';
import { VoiceRecognitionService } from '../assets/voice-recognition-service.js';

const timers = [];
const states = [];
const finals = [];
const partials = [];
class FakeRecognition {
  static instances = [];
  constructor() { FakeRecognition.instances.push(this); }
  start() { this.started = true; this.onstart?.(); }
  stop() { this.stopped = true; this.onend?.(); }
}
globalThis.window = { SpeechRecognition: FakeRecognition, webkitSpeechRecognition: null, setTimeout: (fn) => { timers.push(fn); return timers.length; }, clearTimeout: () => {} };
const service = new VoiceRecognitionService({ shouldRestart: () => true, onState: (value) => states.push(value), onFinal: (value) => finals.push(value), onPartial: (value) => partials.push(value) });
assert.equal(service.supported, true);
assert.deepEqual(service.start(), { ok: true });
assert.equal(FakeRecognition.instances.length, 1);
assert.equal(FakeRecognition.instances[0].lang, 'pt-BR');
assert.equal(FakeRecognition.instances[0].continuous, true);
assert.equal(FakeRecognition.instances[0].interimResults, true);
FakeRecognition.instances[0].onresult({ resultIndex: 0, results: [{ isFinal: false, 0: { transcript: 'mostre o DNA' } }] });
assert.equal(partials[0], 'mostre o DNA');
FakeRecognition.instances[0].onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'Mostre o DNA.', confidence: .82 } }] });
assert.deepEqual(finals[0], { text: 'Mostre o DNA.', confidence: .82 });
FakeRecognition.instances[0].onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'Mostre o nucleoide.', confidence: 0 } }] });
assert.equal(finals[1].confidence, 0);
service.pauseForSpeech();
assert.equal(service.suspendedForSpeech, true);
service.resumeAfterSpeech();
assert.equal(timers.length, 1);
timers.shift()();
assert.equal(FakeRecognition.instances.length, 2);
service.stop();
assert.equal(service.active, false);
assert.ok(states.includes('requesting'));
assert.ok(states.includes('listening'));
console.log('Reconhecimento simulado: idioma, transcrição parcial/final, pausa de áudio e encerramento passaram. Nenhum microfone real foi acessado.');
