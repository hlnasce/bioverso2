export const CHAT_MODES = new Set(['professor', 'investigacao', 'aula-guiada', 'desafio', 'revisao-personalizada']);
export const CHAT_LEVELS = new Set(['descoberta', 'investigacao', 'aprofundamento']);
export const VALID_STRUCTURE_IDS = new Set([
  'cell_capsule', 'cell_wall', 'plasma_membrane', 'cytoplasm', 'nucleoid',
  'chromosomal_dna', 'ribosomes', 'plasmids', 'flagellum', 'fimbriae', 'pili',
]);
export const VALID_ACTION_TYPES = new Set([
  'SELECT_STRUCTURE', 'FOCUS_STRUCTURE', 'ISOLATE_STRUCTURE', 'EXPLODE_STRUCTURE',
  'EXPLODE_ALL', 'REASSEMBLE_STRUCTURE', 'RESTORE_MODEL', 'ROTATE_LEFT',
  'ROTATE_RIGHT', 'ROTATE_UP', 'ROTATE_DOWN', 'ZOOM_IN', 'ZOOM_OUT',
  'GESTURE_ROTATE', 'GESTURE_ZOOM',
]);

export class TeacherChatError extends Error {
  constructor(message, status = 0) { super(message); this.name = 'TeacherChatError'; this.status = status; }
}

export function limitChatHistory(history = []) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((item) => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string' && item.content.trim())
    .map((item) => ({ role: item.role, content: item.content.trim().slice(0, 1000) }))
    .slice(-6);
}

const normalize = (value) => String(value || '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

function actionTypeFromLabel(label) {
  const value = normalize(label);
  if (value.startsWith('selecionar ')) return 'SELECT_STRUCTURE';
  if (value.startsWith('focar em ') || value.startsWith('aproximar modelo ar para examinar ')) return 'FOCUS_STRUCTURE';
  if (value.startsWith('isolar ')) return 'ISOLATE_STRUCTURE';
  if (value.startsWith('separar ')) return 'EXPLODE_STRUCTURE';
  if (value.startsWith('reunir ')) return 'REASSEMBLE_STRUCTURE';
  if (value.startsWith('restaurar ')) return 'RESTORE_MODEL';
  if (value.startsWith('girar left') || value.startsWith('girar modelo ar a esquerda')) return 'ROTATE_LEFT';
  if (value.startsWith('girar right') || value.startsWith('girar modelo ar a direita')) return 'ROTATE_RIGHT';
  if (value.startsWith('girar up') || value.startsWith('inclinar modelo ar para cima')) return 'ROTATE_UP';
  if (value.startsWith('girar down') || value.startsWith('inclinar modelo ar para baixo')) return 'ROTATE_DOWN';
  if (value.startsWith('aproximar camera') || value.startsWith('aumentar escala ar') || value.startsWith('aumentar escala fisica ar')) return 'ZOOM_IN';
  if (value.startsWith('afastar camera') || value.startsWith('diminuir escala ar') || value.startsWith('diminuir escala fisica ar')) return 'ZOOM_OUT';
  if (value.startsWith('rotacao da celula por gestos')) return 'GESTURE_ROTATE';
  if (value.startsWith('controle de zoom com duas maos')) return 'GESTURE_ZOOM';
  return null;
}

function structureIdInLabel(label, catalog) {
  const value = normalize(label);
  const sorted = [...catalog].filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string')
    .sort((a, b) => normalize(b.name).length - normalize(a.name).length);
  const match = sorted.find((item) => value.includes(normalize(item.name)) && VALID_STRUCTURE_IDS.has(item.id));
  return match?.id || null;
}

/** Builds a minimal, allow-listed snapshot. No camera, image, identity, or free-form event data is sent. */
export function createLabContext({ state = null, recentLabels = [], catalog = [] } = {}) {
  const selectedStructureId = VALID_STRUCTURE_IDS.has(state?.selectedId) ? state.selectedId : null;
  const actions = Array.isArray(recentLabels) ? recentLabels.slice(-6).flatMap((label) => {
    if (typeof label !== 'string' || label.length > 180) return [];
    const type = actionTypeFromLabel(label);
    if (!type || !VALID_ACTION_TYPES.has(type)) return [];
    const structureId = structureIdInLabel(label, catalog);
    const structureSpecific = ['SELECT_STRUCTURE', 'FOCUS_STRUCTURE', 'ISOLATE_STRUCTURE', 'EXPLODE_STRUCTURE', 'REASSEMBLE_STRUCTURE'].includes(type);
    if (structureSpecific && !structureId) return [];
    return [{ type, ...(structureId ? { structureId } : {}) }];
  }) : [];
  return {
    labId: 'prokaryotic-cell',
    selectedStructureId,
    recentActions: actions,
    arActive: state?.arActive === true,
  };
}

function cleanContext(context = {}) {
  if (!context || typeof context !== 'object' || Array.isArray(context)) return { labId: 'prokaryotic-cell', selectedStructureId: null, recentActions: [], arActive: false };
  const selectedStructureId = VALID_STRUCTURE_IDS.has(context.selectedStructureId) ? context.selectedStructureId : null;
  const recentActions = Array.isArray(context.recentActions) ? context.recentActions.slice(-6).flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item) || !VALID_ACTION_TYPES.has(item.type)) return [];
    if (item.structureId !== undefined && !VALID_STRUCTURE_IDS.has(item.structureId)) return [];
    return [{ type: item.type, ...(item.structureId ? { structureId: item.structureId } : {}) }];
  }) : [];
  return { labId: 'prokaryotic-cell', selectedStructureId, recentActions, arActive: context.arActive === true };
}

export function createTeacherChatRequest({ message, history = [], mode = 'professor', level = 'descoberta', context = {} }) {
  if (typeof message !== 'string' || !message.trim() || message.trim().length > 1200) {
    throw new TeacherChatError('Escreva uma pergunta de até 1.200 caracteres.');
  }
  if (!CHAT_MODES.has(mode) || !CHAT_LEVELS.has(level)) {
    throw new TeacherChatError('Selecione um modo e um nível de exploração válidos.');
  }
  return { message: message.trim(), history: limitChatHistory(history), mode, level, context: cleanContext(context) };
}

const errorMessages = {
  teacher_not_configured: 'O servidor BIOVERSO está ativo, mas não encontrou um modelo Ollama configurado. Confira a configuração local.',
  model_not_found: 'O modelo configurado não foi encontrado no Ollama. Baixe-o e tente novamente.',
  provider_timeout: 'O modelo local demorou para responder. Tente novamente; modelos podem levar mais tempo na primeira execução.',
  provider_unavailable: 'Não foi possível alcançar o Ollama. Verifique se o aplicativo Ollama está aberto e tente de novo.',
  local_rate_limit: 'Muitas perguntas em pouco tempo. Aguarde um minuto e tente novamente.',
  invalid_request: 'A solicitação não foi aceita pelo servidor. Confira o modo e a pergunta e tente novamente.',
  internal_error: 'O servidor não conseguiu processar a pergunta. Tente novamente.',
};

export async function askTeacher(request, fetchImpl = globalThis.fetch, signal) {
  let response;
  try {
    response = await fetchImpl('/api/teacher/chat', {
      method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request), signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw new TeacherChatError('A resposta foi interrompida ou demorou demais. Você pode tentar novamente.');
    throw new TeacherChatError('Não foi possível conectar ao servidor local do BIOVERSO. Inicie-o e tente novamente.');
  }
  let payload;
  try { payload = await response.json(); }
  catch { throw new TeacherChatError('O servidor devolveu uma resposta inválida.', response.status); }
  if (!response.ok) throw new TeacherChatError(errorMessages[payload?.error] || 'O professor virtual está temporariamente indisponível.', response.status);
  if (typeof payload?.answer !== 'string' || !payload.answer.trim()) throw new TeacherChatError('O serviço não retornou uma resposta legível.', 502);
  return { answer: payload.answer.trim(), mode: payload.mode, level: payload.level, groundedIds: payload.groundedIds || [], referenceIds: payload.referenceIds || [] };
}

export async function checkTeacherService(fetchImpl = globalThis.fetch) {
  const response = await fetchImpl('/api/teacher/health', { credentials: 'same-origin', cache: 'no-store' });
  if (!response.ok) throw new TeacherChatError('O serviço local ainda não respondeu.', response.status);
  const payload = await response.json();
  return { available: payload?.status === 'ok', configured: payload?.configured === true };
}
