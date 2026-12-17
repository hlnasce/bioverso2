export const DISCOVERY_STEPS = Object.freeze([
  { title: 'Descoberta', prompt: 'Vamos conhecer uma célula procarionte? Diga: mostrar célula.', accepts: ['SHOW_CELL', 'RESTORE_CELL'] },
  { title: 'Exploração', prompt: 'Agora escolha uma estrutura. Por exemplo: mostre a parede celular.', accepts: ['EXAMINE_STRUCTURE', 'EXPLAIN_STRUCTURE'] },
  { title: 'Investigação', prompt: 'Você pode comparar a parede celular e a membrana plasmática. Pergunte: qual é a diferença entre elas?', accepts: ['COMPARE_STRUCTURES'] },
  { title: 'Experimentação', prompt: 'Experimente separar a parede celular para observá-la. Diga: separe a parede celular.', accepts: ['SEPARATE_STRUCTURE'] },
  { title: 'Sistematização', prompt: 'Para concluir, pergunte: qual é a função da membrana plasmática?', accepts: ['EXPLAIN_STRUCTURE'] },
]);

export class VoiceDiscovery {
  constructor({ onStep = () => {}, onComplete = () => {} } = {}) {
    this.onStep = onStep;
    this.onComplete = onComplete;
    this.active = false;
    this.index = 0;
  }
  start() {
    if (this.index >= DISCOVERY_STEPS.length) this.index = 0;
    this.active = true;
    this.onStep(DISCOVERY_STEPS[this.index], this.index);
  }
  cancel() { this.active = false; }
  advance(intent) {
    if (!this.active || !DISCOVERY_STEPS[this.index]?.accepts.includes(intent)) return false;
    this.index++;
    if (this.index >= DISCOVERY_STEPS.length) { this.active = false; this.onComplete(); }
    else this.onStep(DISCOVERY_STEPS[this.index], this.index);
    return true;
  }
  current() { return this.active ? DISCOVERY_STEPS[this.index] : null; }
}
