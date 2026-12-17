import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import {
  askTeacher, checkTeacherService, createLabContext, createTeacherChatRequest,
  limitChatHistory, TeacherChatError,
} from '../assets/teacher-chat-core.mjs';
import { createTeacherServer, loadKnowledgeBase } from '../server/local-server.mjs';

const history = Array.from({ length: 9 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `turno ${i}` }));
assert.deepEqual(limitChatHistory(history).map((item) => item.content), ['turno 3', 'turno 4', 'turno 5', 'turno 6', 'turno 7', 'turno 8']);
assert.deepEqual(limitChatHistory([{ role: 'system', content: 'não enviar' }, { role: 'user', content: ' ok ' }]), [{ role: 'user', content: 'ok' }]);

const catalog = [
  { id: 'ribosomes', name: 'Ribossomos' },
  { id: 'nucleoid', name: 'Nucleoide' },
];
const context = createLabContext({
  state: { selectedId: 'ribosomes', arActive: true },
  recentLabels: ['Selecionar Ribossomos', 'Focar em Ribossomos', 'Girar left', 'Rotação da célula por gestos', 'Controle de zoom com duas mãos', 'texto arbitrário'],
  catalog,
});
assert.equal(context.labId, 'prokaryotic-cell');
assert.equal(context.selectedStructureId, 'ribosomes');
assert.equal(context.arActive, true);
assert.deepEqual(context.recentActions, [
  { type: 'SELECT_STRUCTURE', structureId: 'ribosomes' },
  { type: 'FOCUS_STRUCTURE', structureId: 'ribosomes' },
  { type: 'ROTATE_LEFT' },
  { type: 'GESTURE_ROTATE' },
  { type: 'GESTURE_ZOOM' },
]);
assert.deepEqual(createLabContext({ recentLabels: ['Selecionar Mitocôndria', 'texto arbitrário'], catalog }).recentActions, []);

const request = createTeacherChatRequest({
  message: '  Explique o nucleoide  ', history,
  mode: 'investigacao', level: 'aprofundamento',
  context: { ...context, unexpected: 'não enviar', selectedStructureId: 'desconhecida', recentActions: [...context.recentActions, { type: 'EXECUTE_CODE', command: 'x' }] },
});
assert.equal(request.message, 'Explique o nucleoide');
assert.equal(request.history.length, 6);
assert.equal(request.context.labId, 'prokaryotic-cell');
assert.equal(request.context.selectedStructureId, null);
assert.equal(request.context.recentActions.length, 5);
assert.equal(request.context.arActive, true);
assert.equal(request.mode, 'investigacao');
assert.equal(request.level, 'aprofundamento');
assert.throws(() => createTeacherChatRequest({ message: ' ', history: [] }), TeacherChatError);
assert.throws(() => createTeacherChatRequest({ message: 'pergunta', mode: 'arbitrario' }), TeacherChatError);

let captured;
const successFetch = async (url, options) => {
  captured = { url, options };
  return { ok: true, status: 200, json: async () => ({ answer: 'O nucleoide é uma região celular associada ao DNA.', mode: 'professor', level: 'descoberta' }) };
};
const answer = await askTeacher(request, successFetch);
assert.equal(answer.answer, 'O nucleoide é uma região celular associada ao DNA.');
assert.equal(captured.url, '/api/teacher/chat');
assert.equal(captured.options.credentials, 'same-origin');
const sentBody = JSON.parse(captured.options.body);
assert.equal(sentBody.history.length, 6);
assert.equal(sentBody.context.selectedStructureId, null);
assert.equal(Object.hasOwn(sentBody, 'apiKey'), false);

await assert.rejects(() => askTeacher(request, async () => ({ ok: false, status: 503, json: async () => ({ error: 'provider_unavailable' }) })), /Ollama/);
await assert.rejects(() => askTeacher(request, async () => { throw new TypeError('offline'); }), /servidor local/);
await assert.rejects(() => askTeacher(request, async () => ({ ok: true, status: 200, json: async () => ({ answer: '' }) })), /resposta legível/);

const health = await checkTeacherService(async () => ({ ok: true, json: async () => ({ status: 'ok', configured: true }) }));
assert.deepEqual(health, { available: true, configured: true });

const projectRoot = fileURLToPath(new URL('..', import.meta.url));
let providerInstructions = '';
const knowledgeBase = await loadKnowledgeBase(projectRoot);
const server = createTeacherServer({
  provider: { complete: async ({ instructions }) => { providerInstructions = instructions; return { text: 'Resposta contextual de teste.' }; } },
  knowledgeBase,
  staticRoot: projectRoot,
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
try {
  const origin = `http://127.0.0.1:${server.address().port}`;
  const page = await fetch(`${origin}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /teacher-chat/);
  for (const file of ['teacher-chat.js', 'teacher-chat-core.mjs', 'teacher-chat.css', 'prokaryotic-cell.json']) {
    const asset = await fetch(`${origin}/assets/${file}`);
    assert.equal(asset.status, 200, `${file} deve ser servido localmente`);
  }

  const chatResponse = await fetch(`${origin}/api/teacher/chat`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'O que estou observando?', context, history: [], mode: 'professor', level: 'descoberta' }),
  });
  assert.equal(chatResponse.status, 200);
  assert.match(providerInstructions, /"selectedStructure":"ribosomes"/);
  assert.match(providerInstructions, /"type":"SELECT_STRUCTURE","structureId":"ribosomes"/);
  assert.match(providerInstructions, /"type":"GESTURE_ROTATE"/);
  assert.match(providerInstructions, /"type":"GESTURE_ZOOM"/);
  assert.match(providerInstructions, /"arActive":true/);
  assert.match(providerInstructions, /Modo de ensino selecionado \(professor\)/);
  assert.match(providerInstructions, /Nível Descoberta/);
  assert.match(providerInstructions, /não atribui notas/);

  const invalidContextResponse = await fetch(`${origin}/api/teacher/chat`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'O que é isso?', context: { labId: 'prokaryotic-cell', selectedStructureId: 'fake_structure', recentActions: [], arActive: false } }),
  });
  assert.equal(invalidContextResponse.status, 400);
} finally {
  await new Promise((resolve) => server.close(resolve));
}
console.log('Etapa E: contexto mínimo, ações allowlistadas, AR, histórico, endpoint e rejeição de estrutura forjada passaram.');
