# BIOVERSO — Fase 8, Etapa I: relatório de validação final

**Data da validação automatizada:** 17/12/2026  
**Estado:** suíte automatizada aprovada; validação manual integrada por Hugo pendente.  
**Escopo:** regressão técnica e roteiro de validação pedagógica do pacote já aprovado na Etapa H. Nenhuma funcionalidade do produto foi alterada nesta etapa.

## Resultado automatizado

`npm test` terminou com código de saída 0. Todos os grupos executados passaram:

- **Base científica:** 11 estruturas, 8 conceitos, 5 FAQs e 5 referências íntegros.
- **Professor BIOVERSO:** validação de entrada, seleção de evidências, limites de incerteza, adaptador Ollama simulado, motor pedagógico, servidor local e interface de conversa.
- **Integração multimodal:** passagem da pergunta recebida pelo microfone à conversa, reuso da síntese e contexto limitado a identificadores e ações autorizados.
- **Voz:** testes simulados de interpretação, reconhecimento e síntese; não houve acesso a microfone ou alto-falante reais.
- **Gestos:** 11/11 testes unitários da lógica.
- **AR:** 8 verificações de sessão/compatibilidade, 5 de escala/posicionamento e 9 de integração estática.
- **Segurança do servidor:** cabeçalhos, origem, limites de tamanho e frequência, cache, métodos e bloqueio de arquivos sensíveis.

## Limitações da validação

- O transporte para o Ollama nos testes automatizados é simulado; a chamada real, a memória disponível e a latência precisam ser avaliadas no computador de Hugo.
- Testes automatizados não validam captura física de microfone, qualidade da síntese em alto-falantes nem suporte WebXR em aparelho real.
- Passar nos testes não certifica a correção de cada resposta do modelo. Revisão científica e pedagógica humana segue necessária.
- As verificações de servidor local não equivalem a auditoria externa, avaliação jurídica ou certificação de conformidade.

## Próximo passo

Executar o roteiro manual em `README-FASE8-ETAPA-I.md`. A Etapa I permanece em teste até Hugo confirmar **“Etapa I aprovada”** ou solicitar correções. Não publicar sem autorização explícita.
