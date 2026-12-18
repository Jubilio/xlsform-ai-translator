# Deploy gratuito no Render

Este projecto pode hospedar o painel do Excel e o backend de tradução no mesmo serviço Render.

## 1. Preparar o repositório local

```powershell
git pull
npm ci
npm run typecheck
npm test
npm run build
```

## 2. Criar o serviço no Render

1. Entre no Render e escolha **New > Blueprint**.
2. Ligue a sua conta GitHub.
3. Seleccione o repositório `Jubilio/xlsform-ai-translator`.
4. O Render detectará o ficheiro `render.yaml`.
5. Confirme a criação do serviço gratuito.

O serviço utiliza:

```text
Build command: npm ci && npm run build
Start command: npm start
Health check: /api/health
```

## 3. Configurar o provedor de tradução

No painel do serviço Render, abra **Environment**.

### DeepL Free

```env
TRANSLATION_PROVIDER=deepl
DEEPL_API_KEY=SUA_CHAVE
DEEPL_API_URL=https://api-free.deepl.com/v2/translate
```

### DeepL Pro

```env
TRANSLATION_PROVIDER=deepl
DEEPL_API_KEY=SUA_CHAVE
DEEPL_API_URL=https://api.deepl.com/v2/translate
```

### OpenAI

```env
TRANSLATION_PROVIDER=openai
OPENAI_API_KEY=SUA_CHAVE
OPENAI_MODEL=gpt-5.4-mini
OPENAI_BASE_URL=https://api.openai.com/v1
```

### Google Cloud Translation

```env
TRANSLATION_PROVIDER=google
GOOGLE_TRANSLATE_API_KEY=SUA_CHAVE
GOOGLE_TRANSLATE_API_URL=https://translation.googleapis.com/language/translate/v2
```

Active previamente a Cloud Translation API e utilize uma API key restrita a esse serviço.

Nunca coloque chaves no GitHub, no `manifest.xml` ou no frontend.

### Proteger as chaves do servidor

Qualquer pessoa que conheça o URL do serviço pode chamar `/api/translate`. Quando houver uma chave paga no servidor, defina também:

```text
SERVER_ACCESS_CODE=um-codigo-longo-partilhado-com-a-equipa
SERVER_DAILY_CHAR_LIMIT=1000000
SERVER_DAILY_CHAR_LIMIT_PER_IP=300000
```

Os utilizadores introduzem o código em **Configurações → Código de acesso do servidor**. Sem o código, o servidor recusa usar as suas próprias chaves; quem tiver uma chave pessoal continua a poder traduzir com ela. Os limites diários (0 desactiva) contam os caracteres enviados com as chaves do servidor e reiniciam à meia-noite UTC ou quando o serviço reinicia. Pedidos vindos de outra origem no browser são recusados; acrescente origens extra em `ALLOWED_ORIGINS` se necessário.

## 4. Testar o deploy

O Render fornecerá um endereço semelhante a:

```text
https://xlsform-ai-translator.onrender.com
```

Teste:

```text
https://SEU-ENDERECO.onrender.com/api/health
https://SEU-ENDERECO.onrender.com/taskpane.html
https://SEU-ENDERECO.onrender.com/assets/icon-32.png
```

O endpoint de saúde deve devolver `ok: true`.

## 5. Gerar o manifesto de produção

Na pasta do projecto, execute:

```powershell
npm run manifest:production -- https://SEU-ENDERECO.onrender.com
npm run validate:manifest:production
```

Isso cria:

```text
manifest.production.xml
```

O manifesto local `manifest.xml` continua a apontar para `localhost` e permanece disponível para desenvolvimento.

## 6. Instalar o Add-in hospedado

Use `manifest.production.xml` para distribuição interna ou carregamento manual no Excel. Depois de instalado, o Add-in deixa de depender de:

- `npm run dev`;
- certificado localhost;
- sideload de debugging;
- computador local ligado como servidor.

## 7. Actualizações

Cada `git push` para `main` inicia um novo deploy automático no Render. O manifesto não precisa ser reinstalado enquanto o domínio e o ID do Add-in permanecerem iguais.

## Limitações do plano gratuito

O serviço pode entrar em suspensão após inactividade. A primeira abertura ou tradução depois desse período pode demorar mais enquanto o serviço inicia novamente.
