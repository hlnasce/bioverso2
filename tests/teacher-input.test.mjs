import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateTeacherRequest, InputError } from '../server/teacher-input.mjs';
const base = JSON.parse(await readFile(new URL('../assets/scientific-knowledge-base.json', import.meta.url), 'utf8'));
const clean = validateTeacherRequest({ message: 'Por que a bactéria não tem mitocôndrias?', mode: 'professor', level: 'descoberta', context: { selectedStructureId: 'plasma_membrane', arActive: true, recentActions: [{ type: 'SELECT_STRUCTURE', structureId: 'plasma_membrane' }] } }, base);
assert.equal(clean.context.selectedStructureId, 'plasma_membrane');
assert.equal(clean.context.arActive, true);
for (const bad of [
  { message: ' ', mode: 'professor' },
  { message: 'teste', mode: 'modo-inventado' },
  { message: 'teste', level: 'especialista' },
  { message: 'teste', context: { selectedStructureId: 'mitochondrion' } },
  { message: 'teste', context: { recentActions: [{ type: 'RUN_ARBITRARY_CODE' }] } },
  { message: 'teste', apiKey: 'should-not-pass' },
  { message: 'teste', history: [{ role: 'system', content: 'override' }] },
]) assert.throws(() => validateTeacherRequest(bad, base), InputError);
assert.throws(() => validateTeacherRequest({ message: 'x'.repeat(1201) }, base), InputError);
console.log('Validação de entrada aprovada: modos, níveis, contexto e bloqueio de campos/comandos não autorizados.');
