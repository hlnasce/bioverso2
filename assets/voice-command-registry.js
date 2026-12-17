export const STRUCTURE_ALIASES = Object.freeze({
  cell_capsule: ['capsula', 'capsula bacteriana', 'glicocalice'],
  cell_wall: ['parede celular', 'parede bacteriana', 'parede'],
  plasma_membrane: ['membrana plasmatica', 'membrana citoplasmatica', 'membrana'],
  cytoplasm: ['citoplasma'],
  nucleoid: ['nucleoide', 'material genetico', 'dna', 'filamento de dna', 'dna cromossomico', 'cromossomo esquematico', 'cromossomo bacteriano', 'cromossomo principal'],
  ribosomes: ['ribossomos', 'ribossomo'],
  plasmids: ['plasmideos', 'plasmideo', 'dna plasmidial'],
  flagellum: ['flagelo', 'flagelos'],
  fimbriae: ['fimbria', 'fimbrias', 'fimbrias bacterianas'],
  pili: ['pilus', 'pili', 'pilus conjugativo'],
});

export const COMMAND_REGISTRY = Object.freeze([
  { intent: 'ROTATE_LEFT', phrases: ['gire para a esquerda', 'rotacione para a esquerda', 'vire para a esquerda'] },
  { intent: 'ROTATE_RIGHT', phrases: ['gire para a direita', 'rotacione para a direita', 'vire para a direita'] },
  { intent: 'ROTATE_UP', phrases: ['gire para cima', 'rotacione para cima'] },
  { intent: 'ROTATE_DOWN', phrases: ['gire para baixo', 'rotacione para baixo'] },
  { intent: 'ZOOM_IN', phrases: ['aproxime a celula', 'aproxime bastante', 'aumente o zoom', 'faca zoom'] },
  { intent: 'ZOOM_OUT', phrases: ['afaste a celula', 'diminua o zoom', 'afaste a visualizacao'] },
  { intent: 'SHOW_CELL', phrases: ['mostrar celula', 'mostre a celula', 'quero conhecer a celula'] },
  { intent: 'RESTORE_CELL', phrases: ['monte novamente', 'monte novamente a celula', 'reuna as estruturas', 'reorganize a celula', 'coloque tudo no lugar'] },
  { intent: 'RESET_VIEW', phrases: ['volte a posicao inicial', 'reinicie a visualizacao', 'restaure a camera'] },
  { intent: 'RESET_ZOOM', phrases: ['volte ao tamanho original', 'volte ao zoom inicial', 'zoom original'] },
  { intent: 'RESTORE_MODEL', phrases: ['restaure tudo', 'restaurar modelo', 'voltar ao estado original'] },
  { intent: 'UNDO_ACTION', phrases: ['desfaca', 'desfazer a ultima acao'] },
  { intent: 'REDO_ACTION', phrases: ['refaca', 'refazer a acao'] },
]);

export const VOICE_SUGGESTIONS = Object.freeze([
  'Mostre o DNA.',
  'Explique os ribossomos.',
  'Gire a célula.',
  'Quero desmontar a bactéria.',
  'Faça uma pergunta sobre a cápsula.',
]);

export const AUTHORIZED_INTENTS = new Set([
  'ROTATE_LEFT', 'ROTATE_RIGHT', 'ROTATE_UP', 'ROTATE_DOWN', 'ZOOM_IN', 'ZOOM_OUT', 'SET_CAMERA_VIEW',
  'SHOW_CELL', 'RESTORE_CELL', 'RESET_VIEW', 'RESET_ZOOM', 'RESTORE_MODEL', 'UNDO_ACTION', 'REDO_ACTION',
  'EXAMINE_STRUCTURE', 'EXPLAIN_STRUCTURE', 'COMPARE_STRUCTURES', 'ISOLATE_STRUCTURE',
  'HIDE_STRUCTURE', 'SHOW_STRUCTURE', 'SEPARATE_STRUCTURE', 'REASSEMBLE_STRUCTURE',
  'TRANSPARENCY_STRUCTURE', 'DISASSEMBLE_CELL', 'CONFIRM', 'CANCEL',
]);
