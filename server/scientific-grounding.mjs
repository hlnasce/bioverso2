const LEVEL_NAMES = {
  descoberta: 'Descoberta: use linguagem simples e concreta, explicando termos antes de usá-los.',
  investigacao: 'Investigação: estabeleça relações, compare estruturas e formule perguntas que peçam evidências.',
  aprofundamento: 'Aprofundamento: use terminologia e mecanismos com precisão, sem extrapolar o que as fontes sustentam.',
};
const MODE_NAMES = {
  professor: 'Modo Professor: responda como educador paciente e contextualizado; ajude a construir a compreensão.',
  investigacao: 'Modo Investigação: conduza por observação, hipótese, experimentação, análise e síntese; faça uma pergunta útil por vez.',
  'aula-guiada': 'Modo Aula Guiada: organize uma explicação em pequenos passos e verifique a compreensão sem presumir domínio.',
  desafio: 'Modo Desafio: proponha um problema adequado ao nível e dê pistas graduais, sem revelar imediatamente a solução.',
  'revisao-personalizada': 'Modo Revisão Personalizada: retome conceitos relacionados ao diálogo fornecido, sem diagnosticar o estudante.',
};

const normalize = (text) => String(text || '').toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const tokens = (text) => normalize(text).split(/[^a-z0-9]+/).filter((token) => token.length > 3);

function itemText(item) { return JSON.stringify(item); }
function scoreItem(item, queryTokens) {
  const text = normalize(itemText(item));
  return queryTokens.reduce((score, token) => score + (text.includes(token) ? 1 : 0), 0);
}

export function selectGroundedItems(knowledgeBase, message, selectedStructureId) {
  const queryTokens = tokens(message);
  const structure = (knowledgeBase.structures || []).find((item) => item.catalogId === selectedStructureId);
  const candidates = [
    ...(knowledgeBase.concepts || []).map((item) => ({ kind: 'concept', item })),
    ...(knowledgeBase.faq || []).map((item) => ({ kind: 'faq', item })),
    ...(knowledgeBase.investigativePrompts || []).map((item) => ({ kind: 'investigativePrompt', item })),
  ].map((entry) => ({ ...entry, score: scoreItem(entry.item, queryTokens) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const chosen = [
    ...(structure ? [{ kind: 'structure', item: structure }] : []),
    ...candidates,
  ];
  const refIds = new Set(chosen.flatMap(({ item }) => item.referenceIds || []));
  const references = (knowledgeBase.references || []).filter((reference) => refIds.has(reference.id));
  return { entries: chosen, references };
}

export function buildTeacherInstructions({ knowledgeBase, mode, level, context, message }) {
  const selected = selectGroundedItems(knowledgeBase, message, context.selectedStructureId);
  const sources = selected.references.map(({ id, title, url }) => ({ id, title, url }));
  const grounded = selected.entries.map(({ kind, item }) => ({ kind, content: item }));
  const contextSummary = {
    lab: 'Laboratório da célula procariótica — bacilo didático esquemático, sem espécie ou tipo Gram atribuído.',
    selectedStructure: context.selectedStructureId || null,
    recentActions: context.recentActions,
    arActive: context.arActive,
  };
  const instructions = [
    'Você é o Professor Virtual do BIOVERSO. Responda sempre em português brasileiro, com cuidado científico e tom acolhedor.',
    MODE_NAMES[mode], LEVEL_NAMES[level],
    'Use somente o contexto científico fornecido como fundamento factual. Se ele não sustentar uma resposta, diga claramente que a base desta etapa não contém apoio suficiente; faça uma pergunta de esclarecimento ou recomende consulta ao professor humano.',
    'Não invente estruturas, relações, processos, espécies, referências ou URLs. Cite apenas as referências incluídas no contexto, quando pertinentes.',
    'Não generalize características variáveis de bactérias; diferencie fatos gerais, traços variáveis e simplificações do modelo didático.',
    'Bactérias não possuem mitocôndrias. O nucleoide não é um núcleo delimitado por membrana. Não diga que toda bactéria possui cápsula, plasmídeo, flagelo, fímbrias ou pili.',
    'A base científica está organizada e conferida documentalmente, mas sua revisão especializada humana ainda está pendente. Não a descreva como revisão especializada concluída.',
    'A IA não controla o modelo 3D. Não emita código, comandos, JSON de ação ou chamadas de ferramentas; no máximo sugira uma ação em linguagem natural para o estudante aceitar pelos controles do BIOVERSO.',
    'Mantenha respostas concisas, explique o raciocínio em passos pequenos e termine com uma pergunta investigativa quando isso contribuir para aprender.',
    `Contexto do laboratório: ${JSON.stringify(contextSummary)}`,
    `Conhecimento selecionado da base científica: ${JSON.stringify(grounded)}`,
    `Referências autorizadas para esta resposta: ${JSON.stringify(sources)}`,
  ];
  return { instructions: instructions.join('\n\n'), groundedIds: selected.entries.map(({ item }) => item.id), referenceIds: sources.map(({ id }) => id) };
}
