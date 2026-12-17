# BIOVERSO — Fase 8, Etapa F: motor pedagógico

## Estado

Implementada para teste local. A Etapa F aguarda validação e aprovação de Hugo. A Etapa E foi aprovada pelo usuário em 15/12/2026. Não avançar para a Etapa G até aprovação explícita.

## O que foi implementado

- Motor pedagógico modular no servidor, separado da base científica e do adaptador Ollama.
- Estratégia efetiva para os cinco modos já disponíveis na interface: Professor, Investigação, Aula Guiada, Desafio e Revisão Personalizada.
- Ajuste de linguagem e profundidade para Descoberta, Investigação e Aprofundamento.
- Instruções para conduzir investigação e aula em pequenas interações, oferecer pistas graduais em desafios e produzir feedback construtivo sem constranger.
- Uso cauteloso do contexto validado da Etapa E: estrutura selecionada, ações permitidas e histórico recente limitado.
- Instruções contra afirmações de observação não enviada, inferências sobre domínio, notas, perfil persistente ou comandos para o modelo 3D.
- Integração do motor ao pedido enviado ao provedor local. O motor não chama APIs pagas e não grava histórico.
- Atualização da interface e da documentação para distinguir o motor de estratégia pedagógica da avaliação automática.

## Verificações executadas

A suíte completa de verificações automatizadas terminou sem falhas:

- Base científica: 11 estruturas, 8 conceitos, 5 perguntas frequentes e 5 referências conferidas pelo teste existente.
- Professor virtual: validação de entradas e contexto, fundamentação, adaptador Ollama simulado, servidor local e integração do motor pedagógico.
- Motor pedagógico: 15 combinações de modo e nível, instruções específicas, uso limitado de contexto e rejeição de seletores inválidos.
- Voz: verificações existentes de interpretação, reconhecimento e síntese passaram em simulação; não acessaram microfone nem alto-falantes reais.
- Gestos: 11/11 testes unitários passaram.
- AR: verificações existentes de sessão, posicionamento e integração estática passaram; não substituem teste físico de WebXR.

## Limites e itens pendentes

- Os testes do provedor de IA são simulados nesta suíte; não foi feita uma chamada real ao Ollama durante esta validação.
- Ainda falta Hugo testar os cinco modos e três níveis no navegador local e aprovar a etapa.
- O motor seleciona instruções pedagógicas; **não avalia automaticamente respostas, não atribui notas e não confirma aprendizagem**. Essas capacidades não são simuladas como concluídas.
- As instruções orientam o modelo, mas não garantem a qualidade de cada resposta gerada. A revisão científica e pedagógica humana da base continua pendente.
- Conversa e histórico permanecem temporários na sessão. Não há perfil, relatório escolar, contas de estudantes nem persistência de dados.
- O backend continua local e não deve ser exposto à internet. Não foi feita publicação.

## Próxima ação

Siga `README-FASE8-ETAPA-F.md`, teste os modos e níveis no seu computador e informe se aprova a Etapa F ou envie a mensagem de erro/captura sem dados pessoais.
