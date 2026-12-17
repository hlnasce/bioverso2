import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLabContext, createTeacherChatRequest } from '../assets/teacher-chat-core.mjs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../index.html');
const chat = read('../assets/teacher-chat.js');
const voice = read('../assets/voice-controller.js');
const core = read('../assets/teacher-chat-core.mjs');

const catalog = [
  { id: 'ribosomes', name: 'Ribossomos' },
  { id: 'nucleoid', name: 'Nucleoide' },
];
const context = createLabContext({
  state: { selectedId: 'ribosomes', arActive: true },
  recentLabels: ['Selecionar Ribossomos', 'Rotação da célula por gestos', 'evento externo não permitido'],
  catalog,
});
assert.equal(context.selectedStructureId, 'ribosomes');
assert.equal(context.arActive, true);
assert.deepEqual(context.recentActions.map((action) => action.type), ['SELECT_STRUCTURE', 'GESTURE_ROTATE']);
assert.deepEqual(Object.keys(context).sort(), ['arActive', 'labId', 'recentActions', 'selectedStructureId'].sort());
const request = createTeacherChatRequest({ message: 'Explique os ribossomos.', context });
assert.deepEqual(Object.keys(request.context).sort(), Object.keys(context).sort());
assert.equal(JSON.stringify(request).includes('camera'), false);
assert.equal(JSON.stringify(request).includes('audio'), false);

assert.match(html, /data-chat-voice-toggle/);
assert.match(html, /data-chat-voice-status/);
assert.match(html, /ETAPA G · INTEGRAÇÃO MULTIMODAL/);
assert.match(chat, /bioverso:teacher-voice-toggle/);
assert.match(chat, /bioverso:teacher-question/);
assert.match(chat, /bioverso:teacher-answer/);
assert.match(chat, /form\.requestSubmit\(\)/);
assert.match(voice, /new VoiceRecognitionService/);
assert.match(voice, /new VoiceSynthesisService/);
assert.match(voice, /bioverso:teacher-voice-toggle/);
assert.match(voice, /bioverso:teacher-answer/);
assert.match(voice, /bioverso:teacher-question/);

const voiceQuestionBranch = voice.slice(voice.indexOf('onFinal: ({ text, confidence }) =>'), voice.indexOf('onError: handleRecognitionError'));
assert.ok(voiceQuestionBranch.indexOf('if (teacherQuestionMode)') < voiceQuestionBranch.indexOf("enqueueCommand(text, { source: 'voice'"), 'modo de pergunta deve desviar antes do interpretador de comandos');
assert.match(core, /recentActions/);
assert.match(core, /arActive: state\?\.arActive === true/);

console.log('Integração multimodal aprovada: pergunta por microfone encaminhada à conversa, resposta ligada à síntese existente e contexto limitado a IDs/ações permitidos.');
