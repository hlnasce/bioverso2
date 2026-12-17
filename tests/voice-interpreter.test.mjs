import assert from 'node:assert/strict';
import { interpretVoiceCommand, isAuthorizedIntent } from '../assets/voice-command-interpreter.js';
import { normalizeVoiceText } from '../assets/voice-normalizer.js';
import { VoiceDiscovery } from '../assets/voice-discovery.js';
import { VOICE_SUGGESTIONS } from '../assets/voice-command-registry.js';

const cases = [
  ['Mostre o DNA.', 'EXAMINE_STRUCTURE', 'nucleoid'],
  ['Quero visualizar o material genético.', 'EXAMINE_STRUCTURE', 'nucleoid'],
  ['Encontre o nucleoide.', 'EXAMINE_STRUCTURE', 'nucleoid'],
  ['Explique a função do ribossomo.', 'EXPLAIN_STRUCTURE', 'ribosomes'],
  ['Para que serve a cápsula?', 'EXPLAIN_STRUCTURE', 'cell_capsule'],
  ['Gire para a esquerda.', 'ROTATE_LEFT', null],
  ['Gire para a direita.', 'ROTATE_RIGHT', null],
  ['Aproxime os ribossomos.', 'EXAMINE_STRUCTURE', 'ribosomes'],
  ['Retire a parede celular.', 'SEPARATE_STRUCTURE', 'cell_wall'],
  ['Oculte os plasmídeos.', 'HIDE_STRUCTURE', 'plasmids'],
  ['Mostre novamente a parede celular.', 'SHOW_STRUCTURE', 'cell_wall'],
  ['Isole o flagelo.', 'ISOLATE_STRUCTURE', 'flagellum'],
  ['Deixe a membrana transparente.', 'TRANSPARENCY_STRUCTURE', 'plasma_membrane'],
  ['Qual é a diferença entre a parede celular e a membrana plasmática?', 'COMPARE_STRUCTURES', 'cell_wall'],
  ['Monte novamente a célula.', 'RESTORE_CELL', null],
  ['Aumente o zoom.', 'ZOOM_IN', null],
  ['Volte ao tamanho original.', 'RESET_ZOOM', null],
  ['Gire a célula.', 'ROTATE_RIGHT', null],
  ['Faça uma pergunta sobre a cápsula.', 'EXPLAIN_STRUCTURE', 'cell_capsule'],
  ['Olhe de cima.', 'SET_CAMERA_VIEW', null],
  ['Gire 90 graus.', 'ROTATE_RIGHT', null],
  ['Gire para a esquerda 90 graus.', 'ROTATE_LEFT', null],
  ['Quero desmontar a bactéria.', 'DISASSEMBLE_CELL', null],
  ['Por que a bactéria não tem núcleo?', 'EXPLAIN_STRUCTURE', 'nucleoid'],
  ['Mostre o DNA plasmidial.', 'EXAMINE_STRUCTURE', 'plasmids'],
];
for (const [phrase, intent, target] of cases) {
  const result = interpretVoiceCommand(phrase);
  assert.equal(result.intent, intent, `${phrase}: intent`);
  if (target) assert.equal(result.target, target, `${phrase}: target`);
  assert.ok(isAuthorizedIntent(result.intent) || result.intent === 'SET_CAMERA_VIEW', `${phrase}: allowlist`);
}
assert.equal(interpretVoiceCommand('Abra o núcleo da bactéria.').intent, 'UNKNOWN');
assert.equal(interpretVoiceCommand('').intent, 'UNKNOWN');
assert.equal(normalizeVoiceText('Membrána, PLASMÁTICA!'), 'membrana plasmatica');
assert.equal(interpretVoiceCommand('Confirme.').intent, 'CONFIRM');
assert.equal(interpretVoiceCommand('Cancele.').intent, 'CANCEL');
assert.equal(interpretVoiceCommand('Mostre a cápsula e o flagelo.').reason, 'ambiguous-target');
assert.equal(interpretVoiceCommand('Afaste a membrana.').reason, 'ambiguous-action');
assert.equal(interpretVoiceCommand('Gire 90 graus.').degrees, 90);
assert.equal(interpretVoiceCommand('Gire para a esquerda 90 graus.').degrees, 90);
assert.equal(interpretVoiceCommand('Oculte todos os dados pessoais.').intent, 'UNKNOWN');
assert.equal(isAuthorizedIntent('UNKNOWN'), false);
for (const phrase of VOICE_SUGGESTIONS) assert.notEqual(interpretVoiceCommand(phrase).intent, 'UNKNOWN', `sugestão utilizável: ${phrase}`);

let steps = [];
const discovery = new VoiceDiscovery({ onStep: (step, index) => steps.push(index) });
discovery.start();
assert.equal(discovery.current().title, 'Descoberta');
assert.equal(discovery.advance('ROTATE_LEFT'), false);
for (const intent of ['SHOW_CELL', 'EXAMINE_STRUCTURE', 'COMPARE_STRUCTURES', 'SEPARATE_STRUCTURE', 'EXPLAIN_STRUCTURE']) assert.equal(discovery.advance(intent), true);
assert.equal(discovery.active, false);
assert.deepEqual(steps, [0, 1, 2, 3, 4]);
const resumeSteps = [];
const resumable = new VoiceDiscovery({ onStep: (_step, index) => resumeSteps.push(index) });
resumable.start(); resumable.advance('SHOW_CELL'); resumable.cancel(); resumable.start();
assert.equal(resumable.current().title, 'Exploração');
assert.deepEqual(resumeSteps, [0, 1, 1]);
console.log(`${cases.length} frases e verificações adicionais de interpretação, allowlist e roteiro passaram.`);
