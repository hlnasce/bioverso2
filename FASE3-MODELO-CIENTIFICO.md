# BIOVERSO — Fase 3: perfil científico do modelo

## Modelo adotado

**Bacilo didático esquemático, sem atribuição a espécie, cepa ou classificação Gram.** O envelope foi simplificado para distinguir membrana plasmática e parede bacteriana com peptidoglicano. Não representa a anatomia de uma bactéria específica nem um envelope Gram-positivo ou Gram-negativo completo.

A cápsula, os plasmídeos, o flagelo, as fímbrias e o pilus conjugativo são mostrados simultaneamente como **variantes comparativas**. Sua presença na cena não significa que sejam universais ou coexistam no mesmo organismo. A geometria, a quantidade e as dimensões são ampliadas e não estão em escala molecular.

O nucleoide é representado como região difusa, **sem membrana**. O DNA cromossômico está mostrado à parte como filamento esquemático dentro dessa região; plasmídeos aparecem em loops separados. Ribossomos ficam no citoplasma. Parede e membrana possuem IDs e controles independentes.

## Estruturas incluídas

| ID estável | Estrutura | Situação no perfil | Nota de rigor |
|---|---|---|---|
| `cell_capsule` | Cápsula | Traço variável | Camada extracelular comparativa; não é atributo de toda bactéria. |
| `cell_wall` | Parede celular | Perfil com parede | Parede esquemática com peptidoglicano; a arquitetura real varia. |
| `plasma_membrane` | Membrana plasmática | Estrutura celular | Camada distinta da parede e ampliada para leitura. |
| `cytoplasm` | Citoplasma | Estrutura celular | Região interna que abriga os componentes apresentados. |
| `nucleoid` | Nucleoide | Região celular | Não é núcleo e não possui membrana delimitante no modelo. |
| `chromosomal_dna` | DNA cromossômico | Material genético | Filamento estilizado, sem escala molecular. |
| `ribosomes` | Ribossomos | Estrutura celular | Partículas ampliadas; densidade visual não é quantitativa. |
| `plasmids` | Plasmídeos | Traço variável | DNA extracromossômico separado do cromossomo. |
| `flagellum` | Flagelo | Traço variável | Base, gancho e filamento representados de forma esquemática. |
| `fimbriae` | Fímbrias | Traço variável | Apêndices curtos, não universais. |
| `pili` | Pilus conjugativo | Contextual | Exemplo de pilus associado a determinados sistemas; não generalizar função a todos os pili. |

## Referências consultadas

1. [Structure — Medical Microbiology, NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK8477)
2. [Genetics — Medical Microbiology, NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK7908)
3. [Essentials of Glycobiology — NCBI Bookshelf](https://www.ncbi.nlm.nih.gov/books/NBK1945)

Os textos de interface e o catálogo legível pela aplicação estão em `assets/prokaryotic-cell.json`. As referências orientam o conteúdo geral; não constituem validação por especialista humano independente.