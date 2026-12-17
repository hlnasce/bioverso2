# BIOVERSO — Fase 8, Etapa H: relatório técnico

## Estado

Implementação técnica concluída; `npm test` passou em 17/12/2026. A etapa permanece aguardando teste e aprovação explícita de Hugo. Não representa certificação legal, auditoria externa nem autorização para publicação.

## Alterações

- Reforçados os cabeçalhos HTTP com `Content-Security-Policy`, `Referrer-Policy: no-referrer` e `X-Permitted-Cross-Domain-Policies: none`, mantendo os cabeçalhos de MIME, frame e permissões já existentes.
- A CSP permite scripts locais e os dois domínios necessários a recursos externos opcionais (MediaPipe e `model-viewer`); o importmap inline é autorizado por hash específico. Conexões externas permitidas se limitam aos downloads de recursos documentados e à API local do Ollama em loopback.
- Ampliados os testes de servidor para cabeçalhos, política de conteúdo, cache `no-store`, Content-Type, corpo acima do limite, método e limite de frequência com `Retry-After`.
- Atualizada a documentação de privacidade para explicitar destinos externos opcionais, ausência de persistência do servidor BIOVERSO e a necessidade de revisão institucional antes do uso escolar.
- Registrada a aprovação da Etapa G após o teste manual de Hugo.

## Proteções preexistentes mantidas

Servidor local restrito a `127.0.0.1`; Ollama apenas em loopback; validação de host/origem; allowlists de modo, nível, estrutura e ações; limites de pergunta/contexto; ausência de gravação de conversas no backend e respostas `no-store`. As preferências de síntese de voz (enabled, taxa, volume, URI da voz) permanecem no `localStorage`; o conteúdo do chat não é persistido ali pelo BIOVERSO. Arquivos `.env`, `server/` e `tests/` continuam inacessíveis pelo servidor estático.

## Limitações e riscos residuais

- Sem autenticação: adequado apenas ao desenvolvimento local no próprio computador, não a uma rede escolar ou implantação pública.
- O navegador pode enviar fala a seu serviço de reconhecimento. Downloads de modelos/recursos e o visualizador AR opcional usam provedores externos descritos no manual.
- Não foi feita análise jurídica da LGPD, auditoria de dependências, varredura de segurança externa nem avaliação de configuração do Windows/firewall.
- Os testes automatizados não exercitam captura física de áudio/câmera, WebXR real, modelo Ollama real ou política de CSP em todos os navegadores/dispositivos.

## Aprovação

Aguardar teste local de Hugo; não avançar à Etapa I até receber aprovação explícita ou concluir os ajustes solicitados.
