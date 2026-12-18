<p align="center">

## Se a OpenAI indicar um erro de facturação

A mensagem identifica a chave usada. Se indicar **chave do servidor**, a falha é da configuração do serviço. Se indicar **chave pessoal**, consulte a [facturação da API](https://platform.openai.com/settings/organization/billing/overview) da organização associada à chave. A subscrição do ChatGPT é separada. A opção de servidor pode recorrer à chave de sessão das definições se o provedor falhar.

### Usar exclusivamente a sua chave

1. Após analisar o formulário, escolha **A minha chave** na etapa 2, seleccione o provedor (OpenAI, Anthropic Claude, Google Gemini, Compatível OpenAI, DeepL, Microsoft Translator, Google Cloud Translation ou LibreTranslate) e introduza a chave no campo protegido. O Microsoft Translator pede também a região do Azure.
2. Para reutilizá-la, abra **Guardar ou desbloquear neste dispositivo**, escolha uma senha exclusiva de pelo menos 12 caracteres e clique em **Guardar chave**. Ao reabrir o painel, use a senha e **Desbloquear chave**. A cópia cifrada (AES-GCM, PBKDF2-SHA256) fica no armazenamento local do suplemento, fora do ficheiro. Perder a senha ou limpar os dados locais exige voltar a introduzir a chave. Use **Apagar chave guardada** para remover a cópia local.
3. **Testar chave** envia apenas a palavra «Water» para tradução e pode gerar um pequeno custo. **Continuar** abre a estimativa antes de enviar o formulário.
4. Neste modo, o servidor do suplemento recebe a chave por HTTPS em cada pedido e encaminha-o ao provedor escolhido sem guardar a chave nem tentar a do servidor. Esta chave é independente das definições de recuperação dos outros modos. Use apenas numa instalação de confiança.

Para mudar sem repetir a análise, clique em **Continuar grátis com MyMemory** no resultado. O painel mostra um novo resumo antes de enviar os textos. Esta opção requer um idioma de origem explícito.

## Tradução gratuita sem chave

1. Escolha idiomas explícitos, por exemplo inglês e português, e analise as folhas ou a selecção.
2. Em **Configurar**, escolha **Grátis · MyMemory** e clique em **Continuar**. As correspondências exactas do glossário personalizado têm prioridade sobre o glossário integrado e a memória.
3. Confira os textos pendentes e o custo zero no resumo. Só ao clicar em **Traduzir** o painel envia os segmentos pendentes directamente ao MyMemory, pela Internet, sem chave ou conta. A consulta usa uma URL que pode ficar registada no serviço ou em proxies. Não use dados pessoais ou confidenciais.
4. Reveja o resultado antes de gravar. A variante regional não é garantida. O suplemento não muda automaticamente de serviço.

O [limite anónimo](https://mymemory.translated.net/doc/usagelimits.php) é de 5.000 caracteres por dia e pode ser partilhado por utilizadores na mesma rede. A estimativa não conhece a quota restante. O painel divide textos longos entre palavras para respeitar o [limite de 500 bytes](https://mymemory.translated.net/doc/spec.php). Uma palavra maior requer edição ou outro provedor.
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

> **Concebido para equipas humanitárias, organizações não-governamentais, instituições públicas, universidades, investigadores e profissionais de Monitoria e Avaliação.**

O suplemento permite começar um XLSForm do zero, acrescentar idiomas a um formulário existente e traduzir o seu conteúdo linguístico sem alterar os elementos técnicos que o fazem funcionar. Pode traduzir uma selecção de células, criar automaticamente novas colunas de idioma nas folhas `survey` e `choices` e traduzir o título na folha `settings`.

## Interface

### Painel dentro do Microsoft Excel

<p align="center">
  <img src="docs/images/excel-task-pane.svg" alt="XLSForm AI Translator running inside Microsoft Excel" width="100%" />
</p>

### Pré-visualização do painel de desenvolvimento

<p align="center">
  <img src="docs/images/web-panel.svg" alt="Standalone XLSForm AI Translator development panel" width="520" />
</p>

## Principais funcionalidades

- Criação automática das folhas `survey`, `choices` e `settings` com idiomas configuráveis.
- Cabeçalhos multilíngues no formato `Nome + código` ou `Apenas nome`.
- Adição segura de colunas de idioma a XLSForms existentes, sem duplicar convenções equivalentes.
- Verificação prévia das três folhas antes da criação, evitando escritas parciais ou perda de dados.
- Comparação do formulário aberto com um XLSForm canónico para detectar alterações ou conteúdo obrigatório ausente.
- Relatório navegável de validação e exportação para a folha `_validation_report`.
- Tradução da célula ou do intervalo actualmente seleccionado.
- Detecção automática opcional do idioma ao traduzir uma selecção.
- Processamento em lotes controlados pelo número de células e pelo total de caracteres.
- Tradução automática das folhas `survey` e `choices` e do `form_title` em `settings`.
- Criação de colunas como `label::Portuguese`, sem apagar `label::English`.
- Preservação de `${variáveis}`, HTML, URLs, quebras de linha e placeholders.
- Protecção de fórmulas, nomes de variáveis e lógica condicional.
- Preservação da formatação das células.
- Pré-visualização editável antes de aplicar qualquer alteração.
- Glossário humanitário Inglês–Português incorporado.
- Registo oculto de alterações na folha `_translation_log`.
- Backend seguro compatível com OpenAI, Anthropic Claude, Google Gemini, serviços compatíveis com OpenAI (OpenRouter, Mistral, Ollama…), DeepL, Microsoft Translator, Google Cloud Translation e LibreTranslate.
- Modo `mock` para testar o fluxo sem chave de API.
- Testes automáticos e XLSForm de exemplo.

## Casos de uso

- Questionários KoboToolbox e ODK.
- Avaliações rápidas de necessidades.
- Inquéritos domiciliares e comunitários.
- Avaliações de saúde, educação, WASH, segurança alimentar e protecção.
- Monitoria, Avaliação, Responsabilização e Aprendizagem.
- Investigação académica e recolha multilingue de dados.
- Formulários institucionais de ministérios, universidades e organizações humanitárias.

## Público-alvo

- Organizações humanitárias e de desenvolvimento.
- Agências das Nações Unidas e organizações não-governamentais.
- Instituições governamentais.
- Universidades e centros de investigação.
- Equipas de dados, GIS, IM, MEAL e avaliação.
- Consultores e programadores de formulários Kobo/XLSForm.

## Arquitectura

```mermaid
flowchart TD
    A[Microsoft Excel] --> B[Office Add-in]
    B --> C[Criar ou ampliar XLSForm]
    B --> D[Traduzir conteúdo]
    D --> E[Express Backend]
    E --> F[OpenAI, DeepL, Microsoft, Google ou Mock]
```

As chaves de API permanecem no backend e nunca são expostas ao código executado dentro do Excel.

## Requisitos

- Windows 10/11, macOS ou Excel para a Web.
- Microsoft Excel com suporte a Office Add-ins e ao requisito `ExcelApi 1.4`.
- Node.js 20 ou superior; Node.js 22 é recomendado.
- VS Code é recomendado, mas não obrigatório.

## Instalação rápida

### 1. Clonar e abrir o projecto

```powershell
git clone https://github.com/Jubilio/xlsform-ai-translator.git
cd xlsform-ai-translator
```

### 2. Instalar as dependências

```powershell
npm install
```

### 3. Criar o ficheiro de configuração

No PowerShell:

```powershell
Copy-Item .env.example .env
```

No Prompt de Comando:

```cmd
copy .env.example .env
```

O projecto inicia com:

```env
TRANSLATION_PROVIDER=mock
```

Este modo não utiliza uma chave de API e serve para validar o funcionamento do suplemento.

### 4. Criar e confiar no certificado HTTPS local

```powershell
npm run certs
```

No Windows, instale o certificado no repositório de confiança do utilizador:

```powershell
npm run trust:cert:windows
```

No macOS, abra `certs/localhost.crt` no Keychain Access e marque-o como confiável para SSL.

### 5. Iniciar o painel e o backend

```powershell
npm run dev
```

Mantenha este terminal aberto. O painel ficará disponível em `https://localhost:3000` e o backend em `http://localhost:3001`.

### 6. Abrir o suplemento no Excel

Num segundo terminal:

```powershell
npm run sideload
```

O Excel deverá abrir e mostrar o botão **Traduzir XLSForm** no separador **Base/Home**.

Para encerrar a sessão de sideload:

```powershell
npm run stop
```

## Instalação manual no Excel para a Web

1. Abra um ficheiro no Excel para a Web.
2. Seleccione **Base/Home > Add-ins > More Add-ins**.
3. Abra **My Add-ins**.
4. Escolha **Upload My Add-in**.
5. Seleccione `manifest.xml`.
6. Abra o painel **Traduzir XLSForm**.

O servidor local iniciado com `npm run dev` deve permanecer activo.

## Instalação automática no Excel Desktop — Windows

Para instalar o manifesto hospedado através de um Trusted Add-in Catalog:

1. Feche completamente o Excel.
2. Execute `INSTALL_TRUSTED_CATALOG_WINDOWS.bat`.
3. Aceite o pedido de permissão de Administrador.
4. Abra o Excel e seleccione **Home > Add-ins > More Add-ins > Shared Folder**.
5. Escolha **XLSForm AI Translator** e clique em **Add**.

O instalador cria e partilha `C:\OfficeAddins`, copia `manifest.production.xml` e regista o catálogo no Office para o utilizador actual. Consulte [`USER_GUIDE_WINDOWS.md`](USER_GUIDE_WINDOWS.md) para a instalação manual e resolução de problemas.

> O catálogo numa pasta partilhada é um método de sideload/testes internos suportado apenas no Windows; não substitui a implantação institucional através do Microsoft 365.

## Configurar um provedor de tradução

Edite `.env` e escolha um provedor padrão.

### OpenAI

```env
TRANSLATION_PROVIDER=openai
OPENAI_API_KEY=coloque_a_chave_aqui
OPENAI_MODEL=gpt-5.4-mini
```

A chave é utilizada apenas pelo backend. `OPENAI_MODEL` pode ser alterado para outro modelo compatível disponível na conta utilizada.

### DeepL

```env
TRANSLATION_PROVIDER=deepl
DEEPL_API_KEY=coloque_a_chave_aqui
DEEPL_API_URL=https://api-free.deepl.com/v2/translate
```

Para uma conta Pro, utilize `https://api.deepl.com/v2/translate`.

### Microsoft Translator

```env
TRANSLATION_PROVIDER=microsoft
AZURE_TRANSLATOR_KEY=coloque_a_chave_aqui
AZURE_TRANSLATOR_REGION=sua_regiao_azure
```

### Google Cloud Translation

```env
TRANSLATION_PROVIDER=google
GOOGLE_TRANSLATE_API_KEY=coloque_a_chave_aqui
GOOGLE_TRANSLATE_API_URL=https://translation.googleapis.com/language/translate/v2
```

Active a **Cloud Translation API** no projecto Google Cloud e restrinja a API key a esse serviço. A chave é enviada pelo backend através do cabeçalho `X-Goog-Api-Key`, não é incorporada no ficheiro Excel nem exposta na URL.

### Anthropic Claude

```env
TRANSLATION_PROVIDER=anthropic
ANTHROPIC_API_KEY=coloque_a_chave_aqui
# Opcional. Por omissão: claude-opus-5-5. Para reduzir custos: claude-haiku-5-5.
ANTHROPIC_MODEL=claude-opus-5-5
# Opcional: low (padrão), medium, high.
ANTHROPIC_EFFORT=low
```

Crie a chave na Claude Console. Com modelos Opus, Sonnet ou Fable, o backend pede à Anthropic que repita o pedido noutro modelo se o primeiro recusar.

### Google Gemini

```env
TRANSLATION_PROVIDER=gemini
GEMINI_API_KEY=coloque_a_chave_aqui
# Opcional. Por omissão: gemini-flash-latest, que acompanha o modelo Flash actual.
GEMINI_MODEL=gemini-flash-latest
# Opcional. Por omissão: low. O raciocínio do modelo fica curto para a tradução não demorar.
GEMINI_THINKING_LEVEL=low
```

Crie a chave no Google AI Studio. Fixe `GEMINI_MODEL` numa versão concreta se precisar de resultados estáveis entre traduções. Se o modelo escolhido recusar `thinkingLevel`, defina `GEMINI_THINKING_LEVEL=default`.

### Serviço compatível com OpenAI (OpenRouter, Mistral, Groq, Ollama…)

```env
TRANSLATION_PROVIDER=compatible
COMPATIBLE_BASE_URL=https://openrouter.ai/api/v1
COMPATIBLE_MODEL=nome-do-modelo-no-servico
COMPATIBLE_API_KEY=coloque_a_chave_aqui
# Nome mostrado nas mensagens de erro.
COMPATIBLE_LABEL=OpenRouter
```

Qualquer serviço com o endpoint `/chat/completions` funciona. Para um Ollama local use `COMPATIBLE_BASE_URL=http://localhost:11434/v1` e deixe a chave vazia. O endereço e o modelo ficam só no servidor: uma chave pessoal nunca pode desviar o pedido para outro endereço.

### LibreTranslate (gratuito e auto-alojável)

```env
TRANSLATION_PROVIDER=libretranslate
LIBRETRANSLATE_URL=https://libretranslate.example.org
# Opcional: só é preciso se o servidor exigir chave (por exemplo libretranslate.com).
LIBRETRANSLATE_API_KEY=
```

Uma organização pode alojar o seu próprio LibreTranslate (`docker run -p 5000:5000 libretranslate/libretranslate`) para que os textos do formulário não saiam da sua infra-estrutura. O glossário personalizado continua a ser aplicado localmente antes do envio.

Depois de alterar `.env`, reinicie `npm run dev`.

## Como utilizar

### Fluxos principais

| Acção | Quando utilizar | Resultado |
| --- | --- | --- |
| **Criar modelo XLSForm** | Para começar um formulário novo | Cria `survey`, `choices` e `settings` com os cabeçalhos e idiomas seleccionados |
| **Adicionar idiomas** | Para ampliar um XLSForm existente | Acrescenta apenas as colunas linguísticas ausentes e preserva os dados existentes |
| **Analisar estrutura** | Antes de traduzir o formulário | Mostra idiomas reconhecidos, colunas a criar, células traduzíveis e células ignoradas |
| **Comparar com referência** | Para validar uma adaptação contra um formulário canónico | Detecta perguntas, listas, opções e tipos obrigatórios ausentes ou alterados |
| **Traduzir selecção** | Para traduzir células específicas | Gera uma pré-visualização editável do intervalo seleccionado |
| **Traduzir XLSForm** | Para processar as folhas seleccionadas | Traduz colunas linguísticas e, quando seleccionado, `settings.form_title` |

### Criar um modelo XLSForm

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

### Adicionar idiomas a um XLSForm existente

1. Clique em **Criar modelo XLSForm** para abrir o criador.
2. Seleccione os idiomas que pretende acrescentar.
3. Escolha o formato dos cabeçalhos.
4. Clique em **Adicionar idiomas**.

A operação acrescenta as colunas `label`, `hint` e `constraint_message` ausentes em `survey` e a coluna `label` ausente em `choices`. Os dados e a ordem das colunas existentes são preservados. Cabeçalhos equivalentes com ou sem código — por exemplo, `label::Portuguese` e `label::Portuguese (pt)` — são reconhecidos para evitar duplicações.

### Assistente em quatro etapas

O [guia rápido](GUIA_RAPIDO.md#assistente-de-tradução) explica a análise, configuração, estimativa de custos e revisão. Textos repetidos partilham o pedido e podem ser ajustados individualmente. O glossário personalizado aceita pares exactos e a memória opcional guarda traduções aprovadas apenas durante a sessão. A revisão é obrigatória. As ferramentas de análise estrutural, modelos e comparação estão em **Ferramentas XLSForm**.

### Traduzir células seleccionadas

1. Seleccione uma célula ou intervalo com texto.
2. Escolha os idiomas de origem e destino.
3. No modo **Selecção**, clique em **Traduzir selecção**. Escolha como traduzir, clique em **Continuar** e depois em **Traduzir**.
4. Reveja e edite as propostas.
5. Clique em **Aplicar traduções**.

A tradução escreve o resultado no bloco correspondente à direita da selecção e mantém a formatação. Fórmulas, números e células vazias na origem são ignorados. Se o bloco de destino já contiver dados ou fórmulas, active **Substituir traduções existentes** para substituir as células correspondentes; com a opção desactivada, o suplemento bloqueia a operação para proteger o conteúdo existente.

Se não souber o idioma de origem, escolha **Detectar automaticamente**. Esta opção está disponível para **Traduzir selecção** e deixa o provedor detectar o idioma de cada texto. Para traduzir um XLSForm completo, é necessário seleccionar um idioma de origem explícito porque o Add-in utiliza esse idioma para identificar as colunas, como `label::English`.

Para reduzir falhas e latência, cada pedido contém no máximo 30 células e aproximadamente 4.500 caracteres. Textos maiores são automaticamente separados em pedidos adicionais.

### Comparar com um XLSForm de referência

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

### Traduzir um XLSForm completo

1. Abra o ficheiro XLSForm.
2. Escolha, por exemplo, `English` → `Portuguese`.
3. Mantenha `survey` e `choices` seleccionadas.
4. Clique em **Analisar estrutura** para verificar quantas células serão processadas.
5. Clique em **Traduzir XLSForm**, escolha como traduzir e avance para **Continuar** e **Traduzir**.
6. Reveja e edite as traduções propostas.
7. Clique em **Aplicar traduções**.

São reconhecidas as duas convenções comuns de cabeçalhos multilíngues:

```text
label::English  ->  label::Portuguese
hint::English   ->  hint::Portuguese

label::English (en)  ->  label::Portuguese (pt)
hint::English (en)   ->  hint::Portuguese (pt)
```

Quando a coluna de destino não existe, o suplemento cria-a no fim da folha. Quando já existe, por padrão apenas as células vazias são preenchidas.

Se a folha `settings` for seleccionada, o valor de `form_title` é traduzido na própria célula após a pré-visualização. Os campos técnicos `form_id`, `version` e `default_language` permanecem inalterados.

## Colunas traduzidas automaticamente

- `label::<idioma>`
- `hint::<idioma>`
- `guidance_hint::<idioma>`
- `required_message::<idioma>`
- `constraint_message::<idioma>`

## Elementos que não são traduzidos automaticamente

- `type`
- `name`
- `list_name`
- `relevant`
- `constraint`
- `calculation`
- `choice_filter`
- `appearance`
- `repeat_count`
- `default`
- `parameters`
- `bind::*`
- `instance::*`
- fórmulas iniciadas por `=`

## Protecção de conteúdo interno

Antes de enviar texto ao provedor, o suplemento protege elementos como:

```text
${household_name}
<b>Important</b>
https://example.org
\n
```

Depois da tradução, estes elementos são repostos e validados. Qualquer diferença é apresentada como aviso na pré-visualização e registada em `_translation_log`.

> **Protecção de dados:** não envie respostas de participantes, dados pessoais ou informação sensível a serviços externos de tradução. O suplemento foi concebido para traduzir a estrutura do questionário, não os dados recolhidos.

## Testar com o exemplo

Abra:

```text
examples/sample-xlsform.xlsx
```

No modo `mock`, algumas frases comuns são traduzidas e as restantes recebem o prefixo `[DEMO PT]`, indicando claramente que não são traduções finais.

## Verificação técnica

```powershell
npm run validate:manifest
npm run validate:manifest:production
npm run typecheck
npm test
npm run build
```

A validação do manifesto descarrega a ferramenta da Microsoft apenas quando necessária.

## Roadmap

- [ ] Memória de tradução reutilizável entre projectos.
- [ ] Editor de glossários personalizados.
- [ ] Detecção automática do idioma de origem.
- [ ] Pontuação de qualidade e consistência terminológica.
- [ ] Pacotes de glossário para sectores humanitários adicionais.
- [ ] Processamento por lotes com controlo de custos.
- [ ] Vídeo ou GIF curto de demonstração.
- [ ] Publicação no Microsoft AppSource.

Consulte os pedidos e propostas de funcionalidades na secção **Issues** do repositório.

## Perguntas frequentes

### O suplemento altera nomes de variáveis?

Não. Colunas técnicas como `name`, `type`, `relevant`, `constraint` e `calculation` são protegidas.

### As fórmulas são traduzidas?

Não. Células iniciadas por `=` são ignoradas.

### O HTML é preservado?

Sim. As etiquetas HTML são protegidas e repostas depois da tradução.

### Funciona com KoboToolbox?

Sim. O suplemento foi concebido para ficheiros XLSForm compatíveis com KoboToolbox e ODK.

### Pode substituir traduções existentes?

Sim, mas apenas quando a opção **Substituir traduções existentes** estiver activada. Por padrão, o suplemento preenche apenas células vazias.

### Funciona sem Internet?

O fluxo pode ser testado localmente no modo `mock`. Uma tradução real através de qualquer provedor que não seja `mock` requer ligação à Internet e credenciais válidas.

### As chaves de API ficam no Excel?

Não. As chaves são utilizadas exclusivamente pelo backend.

### É possível criar um XLSForm do zero?

Sim. Utilize **Criar modelo XLSForm** para gerar as folhas e os cabeçalhos necessários com os idiomas seleccionados.

### O criador pode apagar um formulário existente?

Não. Se `survey`, `choices` ou `settings` já contiver dados, a criação é cancelada antes de qualquer escrita. Para ampliar o formulário, utilize **Adicionar idiomas**.

### Posso usar cabeçalhos com e sem código de idioma?

Sim. O suplemento suporta tanto `label::Portuguese (pt)` como `label::Portuguese` e evita criar uma segunda coluna quando encontra uma variante equivalente.

## Limitações actuais

- O glossário incorporado é mais completo para Inglês → Português.
- DeepL e Microsoft Translator podem não suportar todos os idiomas apresentados.
- O suplemento não deve ser utilizado para enviar respostas pessoais ou dados sensíveis a serviços externos.
- Em folhas muito grandes, recomenda-se traduzir por blocos e rever previamente os custos da API.
- A qualidade final deve ser revista por uma pessoa fluente no idioma de destino.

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
