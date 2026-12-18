<p align="center">
  <img src="assets/icon-80.png" alt="XLSForm AI Translator icon" width="96" />
</p>

<h1 align="center">XLSForm AI Translator</h1>

<p align="center">
  <strong>Crie, amplie e traduza questionários KoboToolbox/XLSForm directamente no Microsoft Excel, preservando fórmulas, variáveis, placeholders, formatação e a lógica do formulário.</strong>
</p>

<p align="center">
  <em>Create, extend and translate KoboToolbox/XLSForm questionnaires directly inside Microsoft Excel while preserving formulas, variables, placeholders, formatting and form logic.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.4.0-0f766e" alt="Version 1.4.0" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Microsoft%20Excel-Office%20Add--in-217346?logo=microsoftexcel&amp;logoColor=white" alt="Microsoft Excel Office Add-in" />
  <img src="https://img.shields.io/badge/Node.js-%3E%3D20-339933?logo=nodedotjs&amp;logoColor=white" alt="Node.js 20 or later" />
  <img src="https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&amp;logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/license-MIT-yellow" alt="MIT License" />
</p>

[Instalação](#instalação-no-excel) · [Primeira tradução](#primeira-tradução) · [Serviços](#escolher-o-serviço) · [Resolução de problemas](#resolução-de-problemas) · [Desenvolvimento](#desenvolvimento-local)

## Instalação no Excel

Para usar a versão alojada, descarregue o [manifesto de produção](https://raw.githubusercontent.com/Jubilio/xlsform-ai-translator/main/manifest.production.xml). O suplemento requer Excel com suporte a Office Add-ins e `ExcelApi 1.4`. Não precisa de instalar o Node.js para usar esta versão.

| Ambiente | Como abrir o suplemento |
| --- | --- |
| Excel para a Web | Abra um livro e escolha **Home → Add-ins → More Add-ins → My Add-ins → Upload My Add-in**. Seleccione `manifest.production.xml`. |
| Excel para Windows | Siga o [guia de instalação no Windows](USER_GUIDE_WINDOWS.md) ou use o instalador descrito abaixo. |
| Microsoft 365 de uma organização | Se a instalação estiver bloqueada, peça ao administrador que distribua o manifesto pelo catálogo da organização. |

<details>
<summary>Instalar pelo catálogo de pastas partilhadas no Windows</summary>

Descarregue e extraia o [projecto completo](https://github.com/Jubilio/xlsform-ai-translator/archive/refs/heads/main.zip) antes de executar o instalador.


Para instalar o manifesto hospedado através de um Trusted Add-in Catalog:

1. Feche completamente o Excel.
2. Execute `INSTALL_TRUSTED_CATALOG_WINDOWS.bat`.
3. Aceite o pedido de permissão de Administrador.
4. Abra o Excel e seleccione **Home > Add-ins > More Add-ins > Shared Folder**.
5. Escolha **XLSForm AI Translator** e clique em **Add**.

O instalador cria e partilha `C:\OfficeAddins`, copia `manifest.production.xml` e regista o catálogo no Office para o utilizador actual. Consulte [`USER_GUIDE_WINDOWS.md`](USER_GUIDE_WINDOWS.md) para a instalação manual e resolução de problemas.

> O catálogo numa pasta partilhada é um método de sideload/testes internos suportado apenas no Windows. Não substitui a implantação institucional através do Microsoft 365.

</details>

## Primeira tradução

Abra o [XLSForm de exemplo](examples/sample-xlsform.xlsx) e escolha **Traduzir XLSForm** no separador **Base/Home**. Para experimentar sem chave, use o percurso abaixo.

1. **Escolher** — seleccione inglês como origem e português como destino. Mantenha `survey` e `choices` seleccionadas e clique em **Traduzir XLSForm**.
2. **Configurar** — escolha **Grátis · MyMemory**. Ajuste o glossário se necessário e clique em **Continuar**.
3. **Traduzir** — confira o serviço, os textos pendentes e a estimativa. Clique em **Traduzir** para enviar os textos ao serviço escolhido.
4. **Rever** — corrija as propostas, verifique os avisos e clique em **Aplicar traduções**. Guarde o livro.

> Traduza apenas o texto do questionário. Não envie respostas de participantes, dados pessoais ou conteúdo confidencial a serviços externos.

<p align="center">
  <img src="docs/images/excel-configurar.jpg" alt="17 textos identificados e MyMemory seleccionado entre os três modos" width="303" />
  <img src="docs/images/excel-rever.jpg" alt="Pré-visualização editável das perguntas e botão Aplicar traduções" width="303" />
</p>

No Excel, o exemplo produziu **17 traduções sem avisos**. A folha `choices` mostra as opções originais e as traduções lado a lado.

<img src="docs/images/excel-resultado.jpg" alt="Folha choices com label::English e label::Portuguese lado a lado" width="861" />

[Ver as quatro etapas no guia rápido](GUIA_RAPIDO.md#assistente-de-tradução)

## Escolher o serviço

| Opção na etapa 2 | Quando usar | O que precisa |
| --- | --- | --- |
| **Grátis · MyMemory** | Traduzir textos públicos sem criar conta | Internet e idioma de origem explícito |
| **A minha chave** | Usar a sua conta desde o primeiro pedido | Chave do provedor e, para Microsoft Translator, região do Azure |
| **Serviço do servidor** | Usar uma conta disponibilizada pela organização | Provedor configurado e código de acesso, se exigido pelo administrador |
| **Demonstração sem API** | Experimentar o fluxo sem chamar um provedor externo | Escolher a demonstração no serviço do servidor. Os resultados podem incluir o prefixo `[DEMO PT]`. |

### Usar a minha chave

Na etapa **Configurar**, seleccione **A minha chave** e escolha o provedor. O painel aceita OpenAI, Anthropic Claude, Google Gemini, serviços compatíveis com OpenAI, DeepL, Microsoft Translator, Google Cloud Translation e LibreTranslate.

1. Introduza a chave no campo protegido e clique em **Testar chave**. O teste traduz apenas «Water» e pode gerar um pequeno custo.
2. Para reutilizar a chave, abra **Guardar ou desbloquear neste dispositivo**, crie uma senha exclusiva de pelo menos 12 caracteres e clique em **Guardar chave**.
3. Clique em **Continuar** para conferir a estimativa. Na próxima sessão, seleccione o mesmo provedor, introduza a senha e clique em **Desbloquear chave**.

O servidor do suplemento recebe a chave por HTTPS e encaminha o pedido ao provedor escolhido sem tentar a chave do servidor. Use uma instalação de confiança. A cópia local fica cifrada com AES-GCM e PBKDF2-SHA256, fora do livro. Se perder a senha, use **Apagar chave guardada** e introduza a chave novamente.

### Limites do MyMemory

O painel envia os segmentos pendentes directamente ao MyMemory. O texto integra o URL da consulta e pode ficar registado pelo serviço ou por servidores intermediários. Reveja a variante regional antes de aplicar as traduções.


O [limite anónimo](https://mymemory.translated.net/doc/usagelimits.php) é de 5.000 caracteres por dia e pode ser partilhado por utilizadores na mesma rede. A estimativa não conhece a quota restante. O painel divide textos longos entre palavras para respeitar o [limite de 500 bytes](https://mymemory.translated.net/doc/spec.php). Uma palavra maior requer edição ou outro provedor.

## Trabalhar com XLSForms

| Acção | Quando utilizar | Resultado |
| --- | --- | --- |
| **Criar modelo XLSForm** | Para começar um formulário novo | Cria `survey`, `choices` e `settings` com os cabeçalhos e idiomas seleccionados |
| **Adicionar idiomas** | Para ampliar um XLSForm existente | Acrescenta apenas as colunas linguísticas ausentes e preserva os dados existentes |
| **Analisar estrutura** | Antes de traduzir o formulário | Mostra idiomas reconhecidos, colunas a criar, células traduzíveis e células ignoradas |
| **Comparar com referência** | Para validar uma adaptação contra um formulário canónico | Detecta perguntas, listas, opções e tipos obrigatórios ausentes ou alterados |
| **Traduzir selecção** | Para traduzir células específicas | Gera uma pré-visualização editável do intervalo seleccionado |
| **Traduzir XLSForm** | Para processar as folhas seleccionadas | Identifica colunas linguísticas e, quando seleccionado, `settings.form_title` |

O [guia rápido](GUIA_RAPIDO.md#assistente-de-tradução) explica a análise, configuração, estimativa de custos e revisão. Textos repetidos partilham o pedido e podem ser ajustados individualmente. O glossário personalizado aceita pares exactos e a memória opcional guarda traduções aprovadas apenas durante a sessão. A revisão é obrigatória. As ferramentas de análise estrutural, modelos e comparação estão em **Ferramentas XLSForm**.

### Onde ficam as traduções

São reconhecidas as duas convenções comuns de cabeçalhos multilíngues:

```text
label::English  ->  label::Portuguese
hint::English   ->  hint::Portuguese

label::English (en)  ->  label::Portuguese (pt)
hint::English (en)   ->  hint::Portuguese (pt)
```

Quando a coluna de destino não existe, o suplemento cria-a no fim da folha. Quando já existe, por padrão apenas as células vazias são preenchidas.

Se seleccionar a folha `settings` e activar **Substituir traduções existentes**, o valor de `form_title` é traduzido na própria célula após a pré-visualização. Os campos técnicos `form_id`, `version` e `default_language` permanecem inalterados.

Em `survey` e `choices`, o suplemento traduz `label`, `hint`, `guidance_hint`, `required_message` e `constraint_message`. Ignora fórmulas e campos técnicos como `name`, `type`, `relevant`, `constraint` e `calculation`. Verifica variáveis como `${household_name}`, etiquetas HTML, ligações e quebras de linha. Consulte os avisos na revisão e em `_translation_log`.

<details>
<summary>Traduzir células seleccionadas</summary>

1. Seleccione uma célula ou intervalo com texto.
2. Escolha os idiomas de origem e destino.
3. No modo **Selecção**, clique em **Traduzir selecção**. Escolha como traduzir, clique em **Continuar** e depois em **Traduzir**.
4. Reveja e edite as propostas.
5. Clique em **Aplicar traduções**.

A tradução escreve o resultado no bloco correspondente à direita da selecção e mantém a formatação. Fórmulas, números e células vazias na origem são ignorados. Se o bloco de destino já contiver dados ou fórmulas, active **Substituir traduções existentes** para substituir as células correspondentes; com a opção desactivada, o suplemento bloqueia a operação para proteger o conteúdo existente.

Se não souber o idioma de origem, escolha **Detectar automaticamente**. Esta opção está disponível para **Traduzir selecção** e deixa o provedor detectar o idioma de cada texto. Para traduzir um XLSForm completo, é necessário seleccionar um idioma de origem explícito porque o Add-in utiliza esse idioma para identificar as colunas, como `label::English`.

</details>

<details>
<summary>Criar um modelo XLSForm</summary>

1. Clique em **Criar modelo XLSForm**.
2. Escolha o idioma principal e marque os idiomas adicionais.
3. Escolha cabeçalhos com código, como `label::Portuguese (pt)`, ou apenas com o nome do idioma.
4. Introduza `form_title` e `form_id`.
5. Clique em **Criar modelo**.

Por padrão, o criador inicia com Português como idioma principal e Inglês como idioma adicional. Também estão disponíveis Francês, Árabe, Espanhol e Suaíli.

O suplemento cria a seguinte estrutura:

| Folha | Cabeçalhos criados |
| --- | --- |
| `survey` | `Module`, `type`, `name`, `label::<idioma>`, `hint::<idioma>`, `relevant`, `required`, `constraint`, `constraint_message::<idioma>`, `repeat`, `calculation`, `choice_filter`, `parameters`, `appearance` |
| `choices` | `list_name`, `name`, `label::<idioma>`, `filter_admin1`, `filter_admin2`, `order`, `visible`, `filter_2` |
| `settings` | `form_title`, `form_id`, `version`, `default_language` |

O idioma principal é sempre colocado antes dos idiomas adicionais. No formato **Nome + código**, por exemplo, são criados `label::Portuguese (pt)` e `label::English (en)`; no formato **Apenas nome**, são criados `label::Portuguese` e `label::English`.

Antes de escrever, o suplemento verifica `survey`, `choices` e `settings`. Se alguma dessas folhas já contiver dados, toda a criação é cancelada, sem deixar o livro parcialmente alterado.

</details>

<details>
<summary>Adicionar idiomas a um XLSForm existente</summary>

1. Clique em **Criar modelo XLSForm** para abrir o criador.
2. Seleccione os idiomas que pretende acrescentar.
3. Escolha o formato dos cabeçalhos.
4. Clique em **Adicionar idiomas**.

A operação acrescenta as colunas `label`, `hint` e `constraint_message` ausentes em `survey` e a coluna `label` ausente em `choices`. Os dados e a ordem das colunas existentes são preservados. Cabeçalhos equivalentes com ou sem código — por exemplo, `label::Portuguese` e `label::Portuguese (pt)` — são reconhecidos para evitar duplicações.

</details>

<details>
<summary>Comparar com um XLSForm de referência</summary>

Utilize esta funcionalidade quando existe um formulário central ou canónico e pretende confirmar que uma adaptação local continua em conformidade.

1. Abra no Excel o formulário local que pretende validar.
2. Clique em **Comparar com referência**.
3. Seleccione o ficheiro `.xlsx` canónico.
4. Escolha as verificações que pretende executar.
5. Se necessário, indique listas cujas opções podem variar, separadas por vírgula ou linha, como `admin1`, `admin2` e `enumerators`.
6. Clique em **Comparar agora**.

O formulário actual pode ter perguntas, listas e opções adicionais. A validação verifica se tudo o que a referência exige continua presente no formulário actual:

- nomes das perguntas;
- listas definidas em `choices`;
- listas utilizadas pelos tipos `select_one` e `select_multiple` em `survey`;
- opções obrigatórias dentro das listas partilhadas;
- `type` e lista utilizados por cada pergunta partilhada;
- existência das folhas `survey` e `choices`.

Clique num problema para abrir a folha e seleccionar a célula relacionada. Utilize **Guardar relatório** para criar ou actualizar `_validation_report` com a severidade, verificação, folha, elemento, lista, célula e descrição do problema.

O ficheiro de referência é lido localmente no painel do Excel e não é enviado ao servidor. O modelo de comparação é inspirado no pacote [`idem`](https://github.com/impact-initiatives/idem), desenvolvido pela IMPACT Initiatives e disponibilizado sob licença MIT.

</details>

## Resolução de problemas

| Sintoma | O que fazer |
| --- | --- |
| A OpenAI indica facturação da **chave pessoal** | Consulte a [facturação da API](https://platform.openai.com/settings/organization/billing/overview). A subscrição do ChatGPT é separada. |
| Falha da **chave do servidor** | Contacte o administrador ou escolha **A minha chave** para usar a sua conta. |
| Quer continuar sem chave após um erro | Com origem explícita, clique em **Continuar grátis com MyMemory** e confirme o novo resumo. A mudança é manual. |
| A origem automática está indisponível | Escolha o idioma de origem para XLSForms completos e para MyMemory. A detecção automática está disponível no modo **Selecção** com provedores compatíveis. |
| O painel procura `localhost` | Para a versão alojada, instale `manifest.production.xml`. O ficheiro `manifest.xml` depende do servidor local. |

Consulte o [guia rápido](GUIA_RAPIDO.md) e a [resolução de problemas](docs/TROUBLESHOOTING.md).

## Desenvolvimento local

Use Node.js 20 ou superior. Recomenda-se a versão 22. O manifesto local é [manifest.xml](manifest.xml).

```powershell
git clone https://github.com/Jubilio/xlsform-ai-translator.git
cd xlsform-ai-translator
npm ci
# Apenas na primeira configuração, se ainda não existir .env
Copy-Item .env.example .env
npm run certs
npm run dev
```

Mantenha o terminal aberto. O painel usa `https://localhost:3000` e o servidor usa `http://localhost:3001`. Se o Windows não confiar no certificado local, execute `npm run trust:cert:windows`.

Noutro terminal, na pasta do projecto, execute `npm run sideload` para abrir o Excel. Para terminar, execute `npm run stop`. No Excel para a Web, carregue o manifesto local com o servidor activo.

### Configurar o servidor

O [ficheiro de exemplo](.env.example) usa `TRANSLATION_PROVIDER=mock`. Configure as credenciais apenas no ambiente do servidor. Para limitar o uso das chaves da organização, consulte `SERVER_ACCESS_CODE` e as quotas diárias em `.env.example`. Nunca publique o ficheiro `.env`.

<details>
<summary>Ver exemplos de configuração por provedor</summary>

#### OpenAI

```env
TRANSLATION_PROVIDER=openai
OPENAI_API_KEY=coloque_a_chave_aqui
OPENAI_MODEL=gpt-5.4-mini
```

A chave é utilizada apenas pelo backend. `OPENAI_MODEL` pode ser alterado para outro modelo compatível disponível na conta utilizada.

#### DeepL

```env
TRANSLATION_PROVIDER=deepl
DEEPL_API_KEY=coloque_a_chave_aqui
DEEPL_API_URL=https://api-free.deepl.com/v2/translate
```

Para uma conta Pro, utilize `https://api.deepl.com/v2/translate`.

#### Microsoft Translator

```env
TRANSLATION_PROVIDER=microsoft
AZURE_TRANSLATOR_KEY=coloque_a_chave_aqui
AZURE_TRANSLATOR_REGION=sua_regiao_azure
```

#### Google Cloud Translation

```env
TRANSLATION_PROVIDER=google
GOOGLE_TRANSLATE_API_KEY=coloque_a_chave_aqui
GOOGLE_TRANSLATE_API_URL=https://translation.googleapis.com/language/translate/v2
```

Active a **Cloud Translation API** no projecto Google Cloud e restrinja a API key a esse serviço. A chave é enviada pelo backend através do cabeçalho `X-Goog-Api-Key`, não é incorporada no ficheiro Excel nem exposta na URL.

#### Anthropic Claude

```env
TRANSLATION_PROVIDER=anthropic
ANTHROPIC_API_KEY=coloque_a_chave_aqui
# Opcional. Por omissão: claude-opus-5-5. Para reduzir custos: claude-haiku-5-5.
ANTHROPIC_MODEL=claude-opus-5-5
# Opcional: low (padrão), medium, high.
ANTHROPIC_EFFORT=low
```

Crie a chave na Claude Console. Com modelos Opus, Sonnet ou Fable, o backend pede à Anthropic que repita o pedido noutro modelo se o primeiro recusar.

#### Google Gemini

```env
TRANSLATION_PROVIDER=gemini
GEMINI_API_KEY=coloque_a_chave_aqui
# Opcional. Por omissão: gemini-flash-latest, que acompanha o modelo Flash actual.
GEMINI_MODEL=gemini-flash-latest
# Opcional. Por omissão: low. O raciocínio do modelo fica curto para a tradução não demorar.
GEMINI_THINKING_LEVEL=low
```

Crie a chave no Google AI Studio. Fixe `GEMINI_MODEL` numa versão concreta se precisar de resultados estáveis entre traduções. Se o modelo escolhido recusar `thinkingLevel`, defina `GEMINI_THINKING_LEVEL=default`.

#### Serviço compatível com OpenAI (OpenRouter, Mistral, Groq, Ollama…)

```env
TRANSLATION_PROVIDER=compatible
COMPATIBLE_BASE_URL=https://openrouter.ai/api/v1
COMPATIBLE_MODEL=nome-do-modelo-no-servico
COMPATIBLE_API_KEY=coloque_a_chave_aqui
# Nome mostrado nas mensagens de erro.
COMPATIBLE_LABEL=OpenRouter
```

Qualquer serviço com o endpoint `/chat/completions` funciona. Para um Ollama local use `COMPATIBLE_BASE_URL=http://localhost:11434/v1` e deixe a chave vazia. O endereço e o modelo ficam só no servidor: uma chave pessoal nunca pode desviar o pedido para outro endereço.

#### LibreTranslate (gratuito e auto-alojável)

```env
TRANSLATION_PROVIDER=libretranslate
LIBRETRANSLATE_URL=https://libretranslate.example.org
# Opcional: só é preciso se o servidor exigir chave (por exemplo libretranslate.com).
LIBRETRANSLATE_API_KEY=
```

Uma organização pode alojar o seu próprio LibreTranslate (`docker run -p 5000:5000 libretranslate/libretranslate`) para que os textos do formulário não saiam da sua infra-estrutura. O glossário personalizado continua a ser aplicado localmente antes do envio.

Depois de alterar `.env`, reinicie `npm run dev`.

</details>

## Verificação técnica

```powershell
npm run validate:manifest
npm run validate:manifest:production
npm run typecheck
npm test
npm run build
```

A validação do manifesto descarrega a ferramenta da Microsoft apenas quando necessária.

## Documentação

- [Arquitectura](docs/ARCHITECTURE.md) e [relatório de validação](docs/VALIDATION_REPORT.md)
- [Publicação no Render](DEPLOY_RENDER.md) e [histórico de alterações](CHANGELOG.md)
- [Demonstração](docs/DEMO.md) e [política de segurança](SECURITY.md)

## Publicação institucional

Para utilização interna numa organização:

1. Aloje `dist/` e o backend num domínio HTTPS institucional.
2. Substitua todas as ocorrências de `https://localhost:3000` no `manifest.xml` pelo domínio real.
3. Guarde as chaves num gestor de segredos ou em variáveis de ambiente do servidor.
4. Valide o manifesto.
5. Faça a implantação centralizada através do Microsoft 365 Admin Center.
6. Conclua uma revisão de protecção de dados antes de disponibilizar o Add-in.

Consulte também [`SECURITY.md`](SECURITY.md), [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) e [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md).

## Contribuir

Contribuições são bem-vindas.

1. Faça um fork do repositório.
2. Crie uma branch para a alteração: `git checkout -b feature/minha-alteracao`.
3. Faça os commits necessários.
4. Execute `npm run typecheck`, `npm test` e `npm run build`.
5. Abra um Pull Request com uma descrição clara da alteração.

Para falhas de segurança, siga as instruções de [`SECURITY.md`](SECURITY.md) em vez de abrir uma Issue pública.

## Licença

Distribuído sob a licença MIT. Consulte [`LICENSE`](LICENSE).

## Autor

**Jubílio Maússe**

- GitHub: [@Jubilio](https://github.com/Jubilio)
- LinkedIn: [jubiliomausse](https://www.linkedin.com/in/jubiliomausse)

---

<p align="center">
  Desenvolvido para tornar a tradução de XLSForms mais rápida, segura e consistente.
</p>
