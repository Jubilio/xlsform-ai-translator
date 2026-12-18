# Guia rápido — XLSForm AI Translator

## Se a OpenAI indicar um erro de facturação

A mensagem identifica a chave usada. Se indicar **chave do servidor**, a falha é da configuração do serviço. Se indicar **chave pessoal**, consulte a [facturação da API](https://platform.openai.com/settings/organization/billing/overview) da organização associada à chave. A subscrição do ChatGPT é separada. Introduzir a chave só a disponibiliza na sessão. O painel tenta primeiro a chave do servidor e, em caso de falha do provedor, tenta a chave pessoal correspondente, se existir.

Para mudar sem repetir a análise, clique em **Continuar grátis com MyMemory** no resultado. O painel mostra um novo resumo antes de enviar os textos. Esta opção requer um idioma de origem explícito.

## Tradução gratuita sem chave

1. Escolha idiomas explícitos, por exemplo inglês e português, e analise as folhas ou a selecção.
2. Em **Configurar**, clique em **Continuar grátis com MyMemory**. As correspondências exactas do glossário personalizado têm prioridade sobre o glossário integrado e a memória.
3. Confira os textos pendentes e o custo zero no resumo. Só ao clicar em **Traduzir** o painel envia os segmentos pendentes directamente ao MyMemory, pela Internet, sem chave ou conta. A consulta usa uma URL que pode ficar registada no serviço ou em proxies. Não use dados pessoais ou confidenciais.
4. Reveja o resultado antes de gravar. A variante regional não é garantida. O suplemento não muda automaticamente de serviço.

O [limite anónimo](https://mymemory.translated.net/doc/usagelimits.php) é de 5.000 caracteres por dia e pode ser partilhado por utilizadores na mesma rede. A estimativa não conhece a quota restante. O painel divide textos longos entre palavras para respeitar o [limite de 500 bytes](https://mymemory.translated.net/doc/spec.php). Uma palavra maior requer edição ou outro provedor.

## Primeira instalação no Windows

1. Extraia o ZIP para uma pasta normal, por exemplo `Documentos\xlsform-ai-translator`.
2. Instale o Node.js 20 ou superior.
3. Execute `INSTALL_WINDOWS.bat`.
4. Abra `.env` e mantenha `TRANSLATION_PROVIDER=mock` para o primeiro teste, ou configure uma chave de API.
5. Execute `RUN_WINDOWS.bat` e mantenha a janela aberta.
6. Execute `SIDELOAD_EXCEL_WINDOWS.bat` para abrir o Add-in no Excel.

## Primeiro teste

1. Abra `examples\sample-xlsform.xlsx`.
2. No separador **Base/Home**, clique em **Traduzir XLSForm**.
3. Escolha inglês como origem e português como destino. Marque as folhas e clique em **Analisar XLSForm**.
4. Abra **OpenAI, outros serviços e demonstração**, escolha **Demonstração sem API** e clique em **Continuar com este serviço**.
5. Confira a contagem de repetições e clique em **Traduzir**.
6. Reveja as propostas e clique em **Aplicar traduções**. O modo de demonstração pode acrescentar a marca `[DEMO PT]`.

## Assistente de tradução

1. **Analisar**. Escolha **XLSForm** para traduzir as folhas marcadas ou **Selecção** para escrever à direita do intervalo seleccionado. A detecção automática só está disponível em **Selecção**. Mantenha a selecção até aplicar.
2. **Configurar**. Escolha o provedor e, para português, a variante. No glossário, escreva um par por linha, por exemplo `Household = Agregado familiar`. Cada texto completo que coincida exactamente tem prioridade sobre a memória. A OpenAI recebe também os termos como orientação quando há pedidos. Os pares ficam no painel por direcção linguística até ao recarregamento.
3. **Traduzir**. Consulte as repetições. Cada texto distinto pendente segue uma vez por execução. Introduza a tarifa em USD por milhão de caracteres ou, para OpenAI, as tarifas por milhão de tokens de entrada e de saída. A estimativa usa quatro caracteres por token, uma margem por pedido e uma saída de extensão semelhante. Sem tarifa, o custo fica desconhecido. A demonstração e as operações inteiramente locais custam zero em chamadas de tradução. Repetir um pedido após falha pode gerar novos custos.
4. **Rever e aplicar**. Use o filtro para ver os avisos. Corrija traduções vazias ou elementos protegidos alterados. As ocorrências repetidas podem ser editadas separadamente. Ao aplicar, o painel volta a ler as origens. Se mudaram, analise novamente.

A memória é opcional e dura até limpar ou recarregar o painel. Só guarda traduções aplicadas sem avisos e sem versões contraditórias para o mesmo texto. A reutilização exige os mesmos idiomas, provedor, variante e glossários. A limpeza da memória não remove o glossário nem a folha de registo `_translation_log`.

## Encerrar

- Feche a janela de `RUN_WINDOWS.bat` com `Ctrl+C`.
- Execute `STOP_EXCEL_WINDOWS.bat` para remover a sessão de sideload.
