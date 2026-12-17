export const MODES = new Set(['professor', 'investigacao', 'aula-guiada', 'desafio', 'revisao-personalizada']);
export const LEVELS = new Set(['descoberta', 'investigacao', 'aprofundamento']);
export const ACTIONS = new Set([
  'SELECT_STRUCTURE', 'FOCUS_STRUCTURE', 'ISOLATE_STRUCTURE', 'EXPLODE_STRUCTURE',
  'EXPLODE_ALL', 'REASSEMBLE_STRUCTURE', 'RESTORE_MODEL', 'ROTATE_LEFT',
  'ROTATE_RIGHT', 'ROTATE_UP', 'ROTATE_DOWN', 'ZOOM_IN', 'ZOOM_OUT',
  'GESTURE_ROTATE', 'GESTURE_ZOOM',
]);

export class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function validateTeacherRequest(body, knowledgeBase) {
  if (!isPlainObject(body)) throw new InputError('Envie um objeto JSON.');
  const allowed = new Set(['message', 'history', 'mode', 'level', 'context']);
  if (Object.keys(body).some((key) => !allowed.has(key))) throw new InputError('A solicitação contém campos não permitidos.');
  if (typeof body.message !== 'string' || !body.message.trim() || body.message.length > 1200) {
    throw new InputError('A pergunta deve ter entre 1 e 1200 caracteres.');
  }
  const mode = body.mode ?? 'professor';
  const level = body.level ?? 'descoberta';
  if (!MODES.has(mode)) throw new InputError('Modo de aprendizagem inválido.');
  if (!LEVELS.has(level)) throw new InputError('Nível de exploração inválido.');

  const history = body.history ?? [];
  if (!Array.isArray(history) || history.length > 6) throw new InputError('O histórico deve conter no máximo 6 mensagens recentes.');
  const cleanHistory = history.map((entry) => {
    if (!isPlainObject(entry) || !['user', 'assistant'].includes(entry.role) || typeof entry.content !== 'string' || !entry.content.trim() || entry.content.length > 1000) {
      throw new InputError('O histórico contém uma mensagem inválida.');
    }
    return { role: entry.role, content: entry.content.trim() };
  });

  const context = body.context ?? {};
  if (!isPlainObject(context)) throw new InputError('O contexto do laboratório é inválido.');
  const allowedContext = new Set(['labId', 'selectedStructureId', 'recentActions', 'arActive']);
  if (Object.keys(context).some((key) => !allowedContext.has(key))) throw new InputError('O contexto contém campos não permitidos.');
  const labId = context.labId ?? 'prokaryotic-cell';
  if (labId !== 'prokaryotic-cell') throw new InputError('Laboratório não reconhecido nesta etapa.');

  const knownStructures = new Set((knowledgeBase.structures || []).map((item) => item.catalogId));
  const selectedStructureId = context.selectedStructureId ?? null;
  if (selectedStructureId !== null && (typeof selectedStructureId !== 'string' || !knownStructures.has(selectedStructureId))) {
    throw new InputError('Estrutura selecionada não reconhecida no catálogo.');
  }
  const recentActions = context.recentActions ?? [];
  if (!Array.isArray(recentActions) || recentActions.length > 6) throw new InputError('O contexto pode conter até 6 ações recentes.');
  const cleanActions = recentActions.map((entry) => {
    if (!isPlainObject(entry) || Object.keys(entry).some((key) => !['type', 'structureId'].includes(key)) || !ACTIONS.has(entry.type)) {
      throw new InputError('O contexto contém uma ação desconhecida.');
    }
    if (entry.structureId !== undefined && (typeof entry.structureId !== 'string' || !knownStructures.has(entry.structureId))) {
      throw new InputError('O contexto contém uma estrutura desconhecida.');
    }
    return { type: entry.type, ...(entry.structureId ? { structureId: entry.structureId } : {}) };
  });
  if (context.arActive !== undefined && typeof context.arActive !== 'boolean') throw new InputError('O estado de realidade aumentada deve ser verdadeiro ou falso.');

  return {
    message: body.message.trim(),
    history: cleanHistory,
    mode,
    level,
    context: { labId, selectedStructureId, recentActions: cleanActions, arActive: context.arActive === true },
  };
}
