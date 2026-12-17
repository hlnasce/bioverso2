# BIOVERSO — Fase 8, Etapa B: base científica organizada

**Estado:** base estruturada e verificável entregue; revisão científica humana permanece pendente.

## Arquivos adicionados/alterados
- `assets/scientific-knowledge-base.json` — 11 estruturas vinculadas aos IDs estáveis, explicações em três níveis, equívocos comuns, perguntas investigativas, conceitos, relações, FAQ e referências rastreáveis.
- `tests/scientific-knowledge-base.test.mjs` — valida IDs, níveis, referências e o estado explícito da revisão humana.
- `package.json` — inclui o teste da base na suíte geral.

O catálogo original, o GLB e os módulos Interaction Manager, voz, gestos e AR não foram modificados. A base ainda não está conectada a uma interface ou serviço de IA.

## Conteúdo organizado
Inclui todas as 11 estruturas, 8 conceitos transversais (incluindo a ausência de mitocôndrias, nucleoide, parede versus membrana, síntese proteica, plasmídeos/conjugação, variabilidade e limites do modelo), relações entre estruturas, 5 FAQs e 6 perguntas investigativas. Cada conteúdo remete a referências.

## Referências e validação
Foram conferidas páginas do NCBI Bookshelf: *Medical Microbiology* (Structure e Genetics), *Essentials of Glycobiology*, suplemento curricular do NIH sobre bactérias e *Molecular Biology of the Cell* sobre energia bacteriana. URLs e escopo estão no JSON. Conferência documental não equivale à revisão de um especialista humano.

## Limitações
- Revisão científica/pedagógica humana por docente ou especialista em Microbiologia não foi realizada.
- A base ainda não alimenta respostas em execução; essa integração pertence às etapas seguintes.
- A Fase 3 continua em testes; esta entrega não altera seu estado de aprovação.
