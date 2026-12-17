import { STRUCTURE_ALIASES, COMMAND_REGISTRY, AUTHORIZED_INTENTS } from './voice-command-registry.js';
import { normalizeVoiceText } from './voice-normalizer.js';

const aliases = Object.entries(STRUCTURE_ALIASES)
  .flatMap(([id, names]) => names.map((name) => ({ id, name: normalizeVoiceText(name) })))
  .sort((a, b) => b.name.length - a.name.length);

function findStructures(text) {
  const padded = ` ${text} `;
  const matches = [];
  for (const alias of aliases) {
    const token = ` ${alias.name} `;
    const position = padded.indexOf(token);
    if (position < 0) continue;
    const start = position + 1;
    const end = start + alias.name.length;
    if (matches.some((item) => start < item.end && end > item.start)) continue;
    matches.push({ ...alias, start, end });
  }
  matches.sort((a, b) => a.start - b.start);
  const unique = [];
  for (const item of matches) if (!unique.some((entry) => entry.id === item.id)) unique.push(item);
  return unique;
}

export function interpretVoiceCommand(rawText = '') {
  const text = normalizeVoiceText(rawText);
  if (!text) return { intent: 'UNKNOWN', confidence: 0, reason: 'empty', rawText };

  if (/^(sim|confirme|confirmo|confirmar|pode|pode fazer|isso mesmo)$/.test(text)) return { intent: 'CONFIRM', rawText };
  if (/^(nao|cancele|cancela|cancelar|cancela isso|pare|deixa pra la)$/.test(text)) return { intent: 'CANCEL', rawText };
  const structures = findStructures(text);
  const degreeMatch = text.match(/\b(\d{1,3})\s*(?:graus?|°)\b/);
  for (const entry of COMMAND_REGISTRY) {
    if (entry.phrases.some((phrase) => text.includes(normalizeVoiceText(phrase)))) {
      if (entry.intent === 'RESTORE_CELL' && structures.length) continue;
      return { intent: entry.intent, rawText, confidence: 1, ...(degreeMatch && entry.intent.startsWith('ROTATE_') ? { degrees: Math.max(15, Math.min(180, Number(degreeMatch[1]))) } : {}) };
    }
  }
  if (/desmonte|desmontar|desmonta/.test(text) && /celula|bacteria|estruturas/.test(text) && !structures.length) return { intent: 'DISASSEMBLE_CELL', rawText, confidence: .92 };
  const genericQuarterTurn = text.match(/\b(?:gire|rotacione)\s+(\d{1,3})\s*(?:graus?|°)\b/);
  if (genericQuarterTurn) return { intent: 'ROTATE_RIGHT', degrees: Math.max(15, Math.min(180, Number(genericQuarterTurn[1]))), rawText, confidence: .88 };

  const compareCue = /diferenca|compare|comparar|comparacao|versus|entre/.test(text);
  if (compareCue && structures.length >= 2) {
    return { intent: 'COMPARE_STRUCTURES', target: structures[0].id, targets: structures.slice(0, 2).map((item) => item.id), rawText, confidence: 1 };
  }
  if (structures.length > 1) return { intent: 'UNKNOWN', rawText, confidence: 0, reason: 'ambiguous-target', targets: structures.map((item) => item.id) };
  if (/afaste/.test(text) && structures.length) return { intent: 'UNKNOWN', rawText, confidence: 0, reason: 'ambiguous-action', target: structures[0].id };
  if (/dna|material genetico|cromossomo/.test(text) && !structures.length) {
    structures.unshift({ id: 'nucleoid', name: 'material genético' });
  }
  const target = structures[0]?.id || null;

  if (/^(gire|girar|rotacione|rotacionar|vire)\s+(a\s+)?(celula|bacteria)(\s|$)/.test(text)) return { intent: 'ROTATE_RIGHT', rawText, confidence: 0.86 };
  if (/para a esquerda|a esquerda/.test(text) && /gire|girar|rotacione|vire/.test(text)) return { intent: 'ROTATE_LEFT', rawText, confidence: 1 };
  if (/para a direita|a direita/.test(text) && /gire|girar|rotacione|vire/.test(text)) return { intent: 'ROTATE_RIGHT', rawText, confidence: 1 };
  if (/bacteria|celula/.test(text) && /nao tem nucleo|nao possui nucleo|sem nucleo/.test(text)) return { intent: 'EXPLAIN_STRUCTURE', target: 'nucleoid', question: 'no-nucleus', rawText, confidence: .94 };
  if (/olhe de cima|visao superior|vista superior/.test(text)) return { intent: 'SET_CAMERA_VIEW', view: 'top', rawText, confidence: 1 };
  if (/olhe de baixo|visao inferior|vista inferior/.test(text)) return { intent: 'SET_CAMERA_VIEW', view: 'bottom', rawText, confidence: 1 };
  if (/mostre a frente|visao frontal|vista frontal/.test(text)) return { intent: 'SET_CAMERA_VIEW', view: 'front', rawText, confidence: 1 };
  if (/parte de tras|visao traseira|vista traseira/.test(text)) return { intent: 'SET_CAMERA_VIEW', view: 'back', rawText, confidence: 1 };

  if (/qual a diferenca|diferenca entre|compare/.test(text) && structures.length >= 2) return { intent: 'COMPARE_STRUCTURES', target: structures[0].id, targets: structures.slice(0, 2).map((item) => item.id), rawText, confidence: 1 };
  if (/para que serve|qual a funcao|funcao de|o que e|explique|me explique|fale sobre|me conte|por que|pergunta sobre/.test(text) && target) {
    return { intent: 'EXPLAIN_STRUCTURE', target, rawText, confidence: 1 };
  }
  if (/toda bacteria possui flagelo|todas as bacterias possuem flagelo|bacteria tem sempre flagelo/.test(text)) return { intent: 'EXPLAIN_STRUCTURE', target: 'flagellum', question: 'universality', rawText, confidence: 1 };
  if (/membrana.*danific|danific.*membrana/.test(text)) return { intent: 'EXPLAIN_STRUCTURE', target: 'plasma_membrane', question: 'damage', rawText, confidence: 1 };
  if (/monte novamente|reuna|recoloque|junte novamente|reconstrua/.test(text) && target) return { intent: 'REASSEMBLE_STRUCTURE', target, rawText, confidence: 1 };
  if (/mont|reun|reorganiz|tudo no lugar/.test(text) && /celula|estruturas|novamente|bacteria/.test(text) && !target) return { intent: 'RESTORE_CELL', rawText, confidence: .95 };
  if (/mostrar novamente|mostre novamente|exiba|exibir|mostrar outra vez/.test(text) && target) return { intent: 'SHOW_STRUCTURE', target, rawText, confidence: 1 };
  if (/oculte|ocultar|esconda|esconder/.test(text) && target) return { intent: 'HIDE_STRUCTURE', target, rawText, confidence: 1 };
  if (/isole|isolar/.test(text) && target) return { intent: 'ISOLATE_STRUCTURE', target, rawText, confidence: 1 };
  if (/transparente|transparencia/.test(text) && target) return { intent: 'TRANSPARENCY_STRUCTURE', target, rawText, confidence: 1 };
  if (/retire|separe|separar|desmonte/.test(text) && target) return { intent: 'SEPARATE_STRUCTURE', target, rawText, confidence: 1 };
  if (/aproxime|focar|foque|quero observar melhor|mais de perto/.test(text) && target) return { intent: 'EXAMINE_STRUCTURE', target, rawText, confidence: 1 };
  if (/mostre|mostrar|onde esta|encontre|localize|quero ver|quero visualizar|quero observar|destaque|selecione/.test(text) && target) return { intent: 'EXAMINE_STRUCTURE', target, rawText, confidence: 1 };
  if (/aproxime|aumente o zoom|mais perto/.test(text)) return { intent: 'ZOOM_IN', rawText, confidence: .92 };
  if (/afaste|diminua o zoom|mais longe/.test(text)) return { intent: 'ZOOM_OUT', rawText, confidence: .92 };
  if (target) return { intent: 'EXAMINE_STRUCTURE', target, rawText, confidence: .72 };
  return { intent: 'UNKNOWN', rawText, confidence: 0, reason: structures.length ? 'missing-action' : 'no-authorized-intent' };
}

export function isAuthorizedIntent(intent) { return AUTHORIZED_INTENTS.has(intent); }
