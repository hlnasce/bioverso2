# BIOVERSO — Fase 8, Etapa G: relatório de implementação e testes

## Estado

Implementada, aprovada por Hugo após teste local de conversa e microfone. Nenhum recurso futuro é declarado concluído.

## Escopo implementado

- Interface de pergunta por voz no painel do professor, com ativação e desligamento explícitos.
- Reutilização da instância existente de `VoiceRecognitionService` e do `VoiceSynthesisService`; não foi criado segundo fluxo de microfone ou síntese.
- Roteamento de fala do modo de pergunta diretamente para o chat da Etapa D, com limite de 1.200 caracteres.
- Roteamento da resposta da IA para a síntese existente, sem remover a resposta textual.
- As perguntas por voz não executam ações do laboratório. Os comandos de voz da Fase 6 preservam o interpretador e sua lista autorizada quando o modo de pergunta não está ativado.
- O contexto para o professor continua no allowlist: IDs de estrutura válidos, tipos de ações validados e estado booleano de AR. Gestos refletem apenas pelo Interaction Manager; imagens, landmarks, áudio bruto e identidade não são enviados.
- Aviso de privacidade atualizado para informar que o reconhecimento pode usar serviço do navegador.

## Verificações automatizadas

O novo teste multimodal verifica a interface e a passagem dos eventos de pergunta/resposta, o reuso dos serviços de voz, o desvio do caminho de comandos no modo de pergunta e a limitação do contexto. O resultado do novo teste é registrado no comando `npm test`; a suíte inclui as verificações já existentes da base científica, backend Ollama simulado, motor pedagógico, voz simulada, gestos e AR estático.

Os testes automatizados não abrem microfone, não falam por alto-falantes, não chamam Ollama real nem confirmam WebXR em dispositivo físico. Esses pontos pertencem ao roteiro manual desta etapa e aos testes de hardware apropriados.

## Não implementado ou fora do escopo

- O reconhecimento de fala depende da disponibilidade e permissão do navegador e pode usar processamento do provedor do navegador.
- O professor não executa comandos de voz nem ações de gestos/AR; esses sistemas permanecem independentes sob o Interaction Manager.
- Não há armazenamento de áudio, vídeo, conversas entre sessões, perfis, notas ou avaliação formal.
- Revisão científica e pedagógica por especialista humano continua pendente.
- O servidor segue local e não está publicado.

## Como testar

Siga `README-FASE8-ETAPA-G.md`: executar `npm test`, iniciar `npm run teacher:dev`, verificar o chat por texto, ativar a pergunta por voz, confirmar resposta falada quando disponível, desligar o microfone e conferir que comandos por voz, gestos e contexto AR preservam seus fluxos existentes.
