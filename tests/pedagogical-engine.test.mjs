import assert from 'node:assert/strict';
import {
  buildPedagogicalGuidance, PEDAGOGICAL_LEVELS, PEDAGOGICAL_MODES,
} from '../server/pedagogical-engine.mjs';

assert.deepEqual(new Set(PEDAGOGICAL_MODES), new Set(['professor', 'investigacao', 'aula-guiada', 'desafio', 'revisao-personalizada']));
assert.deepEqual(new Set(PEDAGOGICAL_LEVELS), new Set(['descoberta', 'investigacao', 'aprofundamento']));

for (const mode of PEDAGOGICAL_MODES) {
  for (const level of PEDAGOGICAL_LEVELS) {
    const plan = buildPedagogicalGuidance({ mode, level });
    assert.equal(plan.id, `${mode}:${level}`);
    assert.match(plan.instructions, new RegExp(`Modo de ensino selecionado \\(${mode}\\)`));
    const displayLevel = { descoberta: 'Descoberta', investigacao: 'Investigação', aprofundamento: 'Aprofundamento' }[level];
    assert.match(plan.instructions, new RegExp(`Nível ${displayLevel}`));
    assert.match(plan.instructions, /não atribui notas/);
    assert.equal(plan.metadata.selectedStructure, false);
    assert.equal(plan.metadata.validatedActionCount, 0);
  }
}

const investigation = buildPedagogicalGuidance({
  mode: 'investigacao', level: 'investigacao',
  context: {
    selectedStructureId: 'ribosomes',
    recentActions: [{ type: 'SELECT_STRUCTURE' }, { type: 'EXECUTE_CODE', command: 'not allowed' }],
  },
  history: [{ role: 'user', content: 'O que são ribossomos?' }],
});
assert.match(investigation.instructions, /uma pergunta investigativa por resposta/);
assert.match(investigation.instructions, /estrutura selecionada/);
assert.match(investigation.instructions, /tipos de ação validados/);
assert.match(investigation.instructions, /diálogo recente/);
assert.equal(investigation.metadata.selectedStructure, true);
assert.equal(investigation.metadata.validatedActionCount, 1);
assert.equal(investigation.metadata.hasRecentDialogue, true);

const challenge = buildPedagogicalGuidance({ mode: 'desafio', level: 'descoberta' });
assert.match(challenge.instructions, /Não revele a resposta de imediato/);
assert.match(challenge.instructions, /não atribua nota|não atribui notas/);
const guided = buildPedagogicalGuidance({ mode: 'aula-guiada', level: 'aprofundamento' });
assert.match(guided.instructions, /Aguarde a resposta antes de avançar/);
const reviewWithoutContext = buildPedagogicalGuidance({ mode: 'revisao-personalizada', level: 'investigacao' });
assert.match(reviewWithoutContext.instructions, /pergunte qual conceito ele quer revisar/);
assert.throws(() => buildPedagogicalGuidance({ mode: 'executar', level: 'descoberta' }), TypeError);
assert.throws(() => buildPedagogicalGuidance({ mode: 'professor', level: 'expert' }), TypeError);

console.log('Motor pedagógico aprovado: 15 combinações modo/nível, estratégias por modo, contexto limitado e validação de seletores.');
