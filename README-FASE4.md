# BIOVERSO — Fase 4: manipulação avançada do modelo 3D

## Executar para teste local

1. Extraia o pacote completo, preservando a pasta `bioverso` e suas subpastas.
2. Abra um terminal na pasta que contém `index.html`.
3. Inicie um servidor local:
   - Windows: `py -m http.server 8000`
   - macOS/Linux: `python3 -m http.server 8000`
4. Abra `http://localhost:8000/#laboratorio` no mesmo computador. Mantenha o terminal aberto enquanto testa.
5. Para ver o relatório de autotestes no navegador, abra `http://localhost:8000/?bioverso-test=1#laboratorio`.

O projeto é estático e os ativos necessários estão no pacote. Não requer npm, conta, câmera, microfone nem conexão com serviços de IA. Uma conexão à internet pode ser necessária para abrir as referências bibliográficas vinculadas no painel.

## Controles

- **Mouse/toque:** arraste sobre a cena para girar; roda do mouse e gesto de pinça na tela para zoom; toque/clique na cena ou na lista para selecionar.
- **Ferramentas da cena:** rotação automática, aproximar, afastar e restaurar tudo.
- **Câmera:** perspectivas geral, frontal, lateral, superior, inferior e interna; “Focar na estrutura selecionada” enquadra o componente ativo.
- **Estruturas:** use o ícone de olho para ocultar/exibir; “Isolamento completo” deixa só a estrutura ativa; “contextual” mantém as relações visíveis e atenua as demais.
- **Transparência:** ajuste o controle da seleção; o limite conserva alguma visibilidade para evitar apagar a leitura do objeto.
- **Separação global:** controle deslizante e passos de 25% movem as estruturas segundo vetores didáticos. A sequência percorre quatro etapas e pode ser pausada.
- **Separação manual:** com uma estrutura selecionada, use seu controle para afastar apenas aquele componente.
- **Reunir estruturas:** retorna deslocamentos globais e manuais às posições-base.
- **Restaurar tudo:** anima o retorno de posições, rotações, escalas, opacidade, visibilidade, seleção, destaques, câmera e rotação automática.
- **Histórico:** desfazer/refazer registra alterações do estado da sessão. O histórico é local à aba e não é persistido.
- **Identificadores:** a ferramenta na seção “Isolamento e estruturas” mostra os IDs estáveis usados pelas integrações futuras.

Com o canvas focado, as teclas de seta giram, `+`/`-` aproximam/afastam, `0` restaura a câmera e `F` foca a estrutura selecionada. `Ctrl/Cmd+Z` desfaz e `Ctrl/Cmd+Y` refaz.

A separação é uma visualização didática: não representa a célula se desmontando biologicamente. “Visão interna” oculta temporariamente o envelope externo; “Restaurar tudo” recupera o modelo.

## Estado desta entrega

A interface da Fase 2 e o GLB da Fase 3 são preservados. A Fase 4 acrescenta o gerenciador central de interações, estados de estrutura, câmera, isolamento, controle de opacidade, separação progressiva e manual, reorganização, histórico e teclado.

Não estão incluídos nesta fase: AR, rastreamento de mãos, comandos de voz, conexão de IA ou armazenamento remoto. A qualidade de desempenho e compatibilidade precisa ser conferida também em aparelhos físicos. O professor de Biologia ainda deve fazer a revisão do conteúdo científico e do perfil celular definido na Fase 3.
