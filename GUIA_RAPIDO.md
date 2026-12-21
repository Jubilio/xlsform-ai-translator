# Guia rápido — XLSForm AI Translator

Traduza um questionário no Excel, reveja cada proposta e escolha quando gravar as alterações.

[Instalar no Windows](USER_GUIDE_WINDOWS.md) · [Abrir o exemplo](examples/sample-xlsform.xlsx) · [Usar uma chave pessoal](#usar-uma-chave-pessoal) · [Resolver erros](#resolver-erros)

## Primeiro teste

Abra uma cópia do [formulário de exemplo](examples/sample-xlsform.xlsx). No separador **Base/Home**, clique em **Traduzir XLSForm** ou **Translate XLSForm**. Para experimentar sem enviar textos a um provedor externo, escolha a demonstração na etapa 2.

> Use textos do questionário. Evite enviar respostas de participantes, dados pessoais ou informação confidencial a serviços externos.

## Assistente de tradução

Estas capturas do Excel para Windows mostram o percurso gratuito com **MyMemory**. Para repetir o exemplo, escolha esse serviço na etapa 2 em vez da demonstração.

| 1. Escolher | 2. Configurar |
| :---: | :---: |
| <img src="docs/images/excel-escolher.jpg" alt="Inglês para português com survey e choices seleccionadas" width="303" /> | <img src="docs/images/excel-configurar.jpg" alt="17 textos identificados e MyMemory seleccionado entre os três modos" width="303" /> |
| **3. Traduzir** | **4. Rever** |
| <img src="docs/images/excel-traduzir.jpg" alt="Resumo com 5 textos do glossário e 12 para o MyMemory a custo zero" width="318" /> | <img src="docs/images/excel-rever.jpg" alt="Pré-visualização editável das perguntas e botão Aplicar traduções" width="303" /> |

### 1. Escolher o que traduzir

- **XLSForm** — escolha inglês como origem e português como destino. Marque `survey` e `choices` e clique em **Traduzir XLSForm**. Este primeiro clique analisa as folhas e mostra quantos textos encontrou.
- **Selecção** — seleccione um intervalo e clique em **Traduzir selecção**. Mantenha a selecção até aplicar. Reserve espaço à direita. Por exemplo, o resultado de `A2:C10` ocupa `D2:F10`. Só este modo permite **Detectar automaticamente** com serviços compatíveis.

Por omissão, o suplemento preserva traduções existentes. Active **Substituir traduções existentes** apenas se quiser revê-las. Ao incluir `settings` e activar a substituição, a aplicação altera o título `form_title` na própria célula.

### 2. Configurar

| Objectivo | Escolha no painel |
| --- | --- |
| Experimentar sem API | **Serviço do servidor → Demonstração sem API**. A marca `[DEMO PT]` identifica texto de exemplo. |
| Obter uma tradução gratuita | **Grátis · MyMemory**. Escolha um idioma de origem explícito na etapa 1. |
| Pagar com a sua conta desde o primeiro pedido | **A minha chave**. [Configure e teste a chave](#usar-uma-chave-pessoal). |
| Usar o serviço da organização | **Serviço do servidor**. Escolha um provedor disponível. Se for solicitado, introduza o **Código de acesso do servidor** nas definições. |

Em **Glossário, memória e variante**, escolha a variante do português e introduza um par por linha, por exemplo `Household = Agregado familiar`. Uma correspondência exacta do glossário personalizado tem prioridade sobre o glossário integrado e a memória. Os modelos de IA recebem também os termos como orientação.

Clique em **Continuar** para abrir o resumo.

### 3. Traduzir

Confira os idiomas, o serviço, as repetições e os textos pendentes. Cada texto distinto pendente segue uma vez por execução. Em **Calcular custo (opcional)**, introduza as tarifas nas unidades indicadas. Para serviços pagos, uma tarifa em branco significa custo desconhecido.

Clique em **Traduzir** para enviar os textos pendentes. Se o glossário e a memória já resolveram tudo, avance para a revisão.

### 4. Rever e aplicar

Filtre os avisos e corrija traduções vazias, variáveis em falta ou etiquetas alteradas. Pode editar separadamente cada ocorrência de uma frase repetida. Se a origem mudar durante a revisão, repita a análise.

Clique em **Aplicar traduções**. No exemplo, confirme que `label::Portuguese` contém os textos revistos e que `label::English` se manteve intacta. Guarde a cópia do livro.

Na folha `choices`, confira as opções de resposta nas duas línguas.

<img src="docs/images/excel-resultado.jpg" alt="Folha choices com label::English e label::Portuguese lado a lado" width="861" />

A memória opcional reutiliza traduções aplicadas sem avisos nem versões contraditórias, com a mesma configuração. Recarregar o painel limpa a memória da sessão. A folha oculta `_translation_log` permanece no livro e pode conter originais, traduções e avisos.

## Usar uma chave pessoal

### Exemplo no Excel com a OpenAI

O GIF usa uma **chave fictícia** para mostrar a resposta a uma chave inválida e, separadamente, como guardar uma cópia cifrada. Com a sua chave, aguarde **Teste concluído** antes de guardar. Se o teste falhar, [verifique a causa](#resolver-erros) e tente novamente.

![No Excel, seleccionar A minha chave e OpenAI, testar a chave, criar uma senha local e localizar Desbloquear chave](docs/images/openai-chave-pessoal.gif)

[Abrir o GIF em tamanho original](docs/images/openai-chave-pessoal.gif)

### Configurar e reutilizar a chave

1. Na etapa 2, escolha **A minha chave** e seleccione OpenAI, Anthropic Claude, Google Gemini, Compatível OpenAI, DeepL, Microsoft Translator, Google Cloud Translation ou LibreTranslate.
2. Introduza a chave no campo **Chave de API**. Para Microsoft Translator, preencha também **Região do Azure**.
3. Clique em **Testar chave**. O teste traduz apenas «Water», sem dados do livro, e pode gerar um pequeno custo. Confira a resposta antes de continuar.
4. Para reutilizar a chave, abra **Guardar ou desbloquear neste dispositivo**, crie uma senha diferente da chave com pelo menos 12 caracteres e clique em **Guardar chave**.
5. Ao reabrir o suplemento, seleccione o mesmo provedor, introduza a senha e clique em **Desbloquear chave**. Se perder a senha, use **Apagar chave guardada** e introduza a chave de novo.

Neste modo, o servidor do suplemento encaminha cada pedido usando apenas a sua chave. A cópia guardada fica cifrada no armazenamento local do suplemento, fora do livro. Use uma instalação de confiança.

## Tradução gratuita sem chave

O MyMemory recebe os textos directamente do painel pela Internet. O texto faz parte do endereço da consulta e pode ficar registado pelo serviço ou por intermediários. Reveja sempre a variante regional.

O painel prevê até 5 000 caracteres por dia em utilização anónima. A [quota do serviço](https://mymemory.translated.net/doc/usagelimits.php) pode ser partilhada pela rede e o painel desconhece o saldo. O suplemento divide frases entre palavras para respeitar o [limite por pedido](https://mymemory.translated.net/doc/spec.php) de 500 bytes. Se uma única palavra exceder esse limite, edite o texto ou escolha outro provedor.

## Resolver erros

| Mensagem ou situação | Acção |
| --- | --- |
| Chave inválida ou expirada | Confirme o provedor e a chave. Repita **Testar chave**. |
| Facturação da OpenAI | Se a mensagem indicar chave pessoal, consulte a [facturação da API](https://platform.openai.com/settings/organization/billing/overview). A subscrição do ChatGPT é separada. Para uma chave do servidor, contacte o administrador. |
| Quota esgotada no Gemini ou noutro serviço | Verifique a quota da conta indicada ou escolha outro serviço. Um limite temporário de pedidos pode justificar tentar mais tarde. |
| Quer continuar sem chave após uma falha | Com origem explícita, clique em **Continuar grátis com MyMemory**. Confira o novo resumo antes de enviar. A mudança é manual. |

Repetir um pedido pago pode gerar custos adicionais. Para criar modelos, acrescentar idiomas ou comparar formulários, consulte [Trabalhar com XLSForms](README.md#trabalhar-com-xlsforms).
