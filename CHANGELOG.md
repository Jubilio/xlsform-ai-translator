# Changelog

## Unreleased

- Gemini: o erro 429 distingue a quota diária grátis esgotada (QUOTA), o limite por minuto (RATE_LIMIT) e um modelo sem plano grátis (BILLING); o log do servidor mostra o estado HTTP e a quota, sem textos.
- Gemini: raciocínio do modelo em `low` por omissão (`GEMINI_THINKING_LEVEL`) e tempo limite de 120 s, para que lotes de 30 células não excedam o tempo. O erro 429 do Gemini passa a aparecer como limite de pedidos, e não como problema de facturação.
- O botão principal do primeiro passo passa a dizer **Traduzir selecção** / **Traduzir XLSForm** (antes "Analisar…"), e o primeiro passo chama-se **Escolher**.
- Etapa **Configurar** reorganizada em três escolhas: **Grátis · MyMemory**, **Serviço do servidor** e **A minha chave**. A lista do servidor mostra só os provedores configurados e marca o padrão; os provedores aparecem agrupados entre modelos de IA e tradução automática.
- **A minha chave** passa a funcionar com todos os provedores, não só com a OpenAI, com uma cópia cifrada por provedor e região do Azure para o Microsoft Translator.
- Novos provedores: Anthropic Claude, Google Gemini, qualquer serviço compatível com OpenAI Chat Completions (OpenRouter, Mistral, Groq, Ollama…) e LibreTranslate.
- Registo único de provedores no backend: cada provedor novo é um ficheiro e uma entrada em `server/providers/index.ts`.
- Regras de tradução partilhadas por todos os provedores LLM, incluindo glossário personalizado, estilo e protecção de placeholders.
- `/api/providers` passa a devolver o catálogo de provedores e o estado de configuração de cada um.
- Protecção das chaves do servidor: pedidos de outras origens são recusados, `SERVER_ACCESS_CODE` opcional e limites diários de caracteres (`SERVER_DAILY_CHAR_LIMIT`, `SERVER_DAILY_CHAR_LIMIT_PER_IP`). O código de acesso é introduzido nas Configurações do painel.
- Uma falha num lote já não perde o trabalho feito: os lotes concluídos ficam guardados, falhas temporárias (rede, 5xx, limite, tempo) são repetidas até 2 vezes e **Traduzir** continua só com os restantes.
- O glossário (humanitário e personalizado) passa a ser aplicado com Google, DeepL, Microsoft, LibreTranslate e MyMemory: os termos são fixados como tokens e repostos com a tradução aprovada. Os provedores LLM continuam a recebê-lo no prompt.
- `settings.form_title` só é traduzido com **Substituir traduções existentes**, porque substitui o título original.
- Removida a dependência `deepl-node`, que não era usada, e actualizadas dependências com vulnerabilidades conhecidas.

- Google Cloud Translation — Basic v2 como novo provedor do backend e das chaves pessoais de fallback.
- Detecção automática do idioma de origem para **Traduzir selecção**, suportada por todos os provedores reais.
- Lotes limitados simultaneamente a 30 células e aproximadamente 4.500 caracteres para reduzir erros de tamanho e latência.
- Validação no backend do total de caracteres enviado por pedido.
- Comparação de um formulário aberto com um XLSForm canónico, inspirada no pacote `idem` da IMPACT Initiatives.
- Verificação de perguntas, listas, opções, folhas obrigatórias e correspondência de `type`/lista por pergunta.
- Navegação directa para problemas encontrados e exportação para `_validation_report`.
- Leitura local do ficheiro de referência no painel, sem envio do XLSForm ao backend.
- A opção **Substituir traduções existentes** passa a permitir que **Traduzir selecção** substitua dados ou fórmulas no bloco de destino à direita.
- Correcção do cache do painel: HTML sem cache e bundles JavaScript com hash de conteúdo impedem combinações entre interface nova e código antigo.
- Criador de modelos XLSForm com folhas `survey`, `choices` e `settings`, idiomas configuráveis e dois formatos de cabeçalho.
- Função para adicionar idiomas a formulários existentes sem duplicar colunas nem substituir dados.
- Instalador automático para configurar um Trusted Add-in Catalog no Excel Desktop para Windows.
- Correcção da resolução do caminho do manifesto em versões do Windows PowerShell onde `$PSScriptRoot` não está disponível durante a avaliação dos parâmetros.
- Correcção dos ícones do Excel: todas as imagens do catálogo e da faixa passam a usar o mesmo host HTTPS e a versão do manifesto é incrementada para renovar o cache do Office.
- Suporte a cabeçalhos XLSForm com ou sem códigos de idioma, como `label::English` e `label::English (en)`.
- Tradução opcional de `settings.form_title`, preservando os campos técnicos da folha.

## 1.0.0 — 2026-07-21

- Tradução de selecção e de XLSForm completo.
- Suporte a OpenAI, DeepL, Microsoft Translator e modo mock.
- Protecção de placeholders, HTML, URLs e fórmulas.
- Pré-visualização, validação e registo de alterações.
- Glossário humanitário Inglês–Português.
