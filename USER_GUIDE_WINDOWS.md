# Instalar o XLSForm AI Translator no Excel para Windows

Para utilizar a versão alojada no Render, instale o manifesto **`manifest.production.xml`**. O Excel carrega o painel pela Internet. Dispensa Node.js, certificados locais e um servidor no computador.

[Instalação automática](#instalação-automática) · [Instalação manual](#instalação-manual) · [Primeiro teste](#primeiro-teste) · [Problemas comuns](#problemas-comuns) · [Guia rápido](GUIA_RAPIDO.md)

## Antes de começar

Confirme que utiliza Windows 10 ou 11 e uma versão do Excel com suporte a suplementos do Office e `ExcelApi 1.4`. Guarde os livros abertos antes de fechar o Excel.

| Situação | Caminho recomendado |
| --- | --- |
| Excel para Windows com autorização para instalar | Descarregue o [projecto completo em ZIP](https://github.com/Jubilio/xlsform-ai-translator/archive/refs/heads/main.zip) e siga a instalação automática. |
| Já tem um catálogo de confiança ou precisa de o configurar manualmente | Descarregue o [manifesto de produção](https://raw.githubusercontent.com/Jubilio/xlsform-ai-translator/main/manifest.production.xml). Se o navegador mostrar o XML, guarde-o com o nome `manifest.production.xml`, sem acrescentar `.txt`. |
| Computador gerido pela organização | Se os catálogos estiverem bloqueados, peça ao administrador a distribuição centralizada pelo Microsoft 365. |
| Excel no navegador | Siga a [instalação na Web](#excel-para-a-web). |
| Desenvolvimento local | Use `manifest.xml` e siga as [instruções de desenvolvimento](README.md#desenvolvimento-local). |

A [Microsoft descreve o catálogo de pasta partilhada](https://learn.microsoft.com/en-us/office/dev/add-ins/testing/create-a-network-shared-folder-catalog-for-task-pane-and-content-add-ins) como uma opção de teste no Windows. Para distribuir o suplemento em toda a organização, prefira a implantação centralizada.

**Verifique a ligação.** Abra o [estado do serviço](https://xlsform-ai-translator.onrender.com/api/health). Procure `"ok":true` e `"service":"xlsform-ai-translator"`. O primeiro acesso pode demorar. A página de estado confirma a ligação ao servidor. A leitura das folhas e a aplicação das traduções exigem o painel dentro do Excel.

## Instalação automática

1. Extraia o ZIP completo para uma pasta local. Confirme que encontra `INSTALL_TRUSTED_CATALOG_WINDOWS.bat`, `manifest.production.xml` e a pasta `scripts` no mesmo directório.
2. Guarde o trabalho e feche todas as janelas do Excel. O instalador interrompe a operação se detectar o Excel em execução.
3. Execute `INSTALL_TRUSTED_CATALOG_WINDOWS.bat`. Autorize a elevação de privilégios apenas se confiar na origem do pacote e tiver permissão para instalar.
4. Aguarde a mensagem de conclusão. Se aparecer um erro, consulte [Problemas comuns](#problemas-comuns).
5. Avance para [Adicionar o suplemento ao Excel](#adicionar-o-suplemento-ao-excel).

O instalador executa [o script do catálogo](scripts/install-trusted-catalog-windows.ps1), cria `C:\OfficeAddins`, copia o manifesto de produção e configura a partilha `OfficeAddins`. Ao criar a partilha, concede leitura ao utilizador actual. Verifica o caminho de rede e regista o catálogo no Office para esse utilizador.

> Reserve a pasta partilhada para manifestos de confiança. Mantenha livros, ficheiros `.env`, chaves e senhas fora dela.

## Instalação manual

Se o instalador já terminou com sucesso, passe directamente à [adição no Excel](#adicionar-o-suplemento-ao-excel). Se já existir um catálogo autorizado, peça ao responsável que coloque aí o manifesto e utilize o caminho fornecido.

### Criar e verificar a partilha

1. Crie `C:\OfficeAddins` e copie para lá `manifest.production.xml`.
2. No Explorador de Ficheiros, abra as propriedades da pasta e escolha **Sharing → Advanced Sharing → Share this folder**.
3. Atribua o nome `OfficeAddins` à partilha. Confirme que a conta que utiliza o Excel tem acesso de leitura à pasta e à partilha.
4. Execute `hostname` no PowerShell para consultar o nome do computador. Substitua `NOME-DO-PC` em `\\NOME-DO-PC\OfficeAddins` pelo resultado.
5. Cole esse caminho na barra de endereços do Explorador. Confirme que consegue ver e abrir o manifesto antes de continuar.

### Registar o catálogo

1. No Excel, abra **File → Options → Trust Center → Trust Center Settings → Trusted Add-in Catalogs**.
2. Em **Catalog Url**, introduza o caminho de rede verificado, por exemplo `\\PC-CAMPO\OfficeAddins`. Use o endereço da pasta, sem o nome do ficheiro XML.
3. Clique em **Add catalog**, marque **Show in Menu** e confirme com **OK**.
4. Guarde os livros e reinicie o Excel.

## Adicionar o suplemento ao Excel

1. Abra um livro e escolha **Home → Add-ins → More Add-ins → Shared Folder**. Os nomes dos menus podem variar com o idioma do Office.
2. Seleccione **XLSForm AI Translator** e clique em **Add**.
3. No separador **Base/Home**, procure **Traduzir XLSForm** ou **Translate XLSForm**. Clique para abrir o painel lateral.

| Botão no Excel em inglês | Painel em português |
| :---: | :---: |
| <img src="docs/images/excel-botao.jpg" alt="Botão Translate XLSForm no separador Home" width="70" /><br>Para mudar o idioma, abra a roda dentada do painel e escolha **Settings → Interface language → Português**. | <img src="docs/images/excel-escolher.jpg" alt="Inglês para português com survey e choices seleccionadas" width="303" /> |

## Primeiro teste

Use uma cópia de [sample-xlsform.xlsx](examples/sample-xlsform.xlsx), também disponível na pasta `examples` do ZIP.

1. **Escolher** — seleccione **XLSForm**, inglês como origem, português como destino e as folhas `survey` e `choices`. Clique em **Traduzir XLSForm** para ver a contagem de textos.
2. **Configurar** — escolha **Serviço do servidor → Demonstração sem API** e clique em **Continuar**.
3. **Traduzir** — confira o resumo e clique em **Traduzir**. Algumas propostas podem incluir `[DEMO PT]`.
4. **Rever** — verifique os avisos e clique em **Aplicar traduções**. Confirme que os textos em inglês permanecem no livro e que surgiram colunas em português.

### Como confirmar o resultado

Depois de aplicar, procure **Resultado** no fundo do painel. Nesta execução com MyMemory, o suplemento traduziu 17 células e ignorou 8. A contagem depende do conteúdo e das opções escolhidas.

<img src="docs/images/excel-resumo.jpg" alt="Resultado no Excel com 17 células traduzidas, 8 ignoradas e nenhum aviso" width="277" />

Para obter traduções reais, reabra uma cópia limpa do exemplo. As células preenchidas pela demonstração podem ser ignoradas numa segunda execução.

- **Grátis · MyMemory** exige origem explícita e envia os textos ao serviço externo. Use apenas conteúdo público.
- **A minha chave** usa exclusivamente a sua conta. Siga o [teste e armazenamento da chave pessoal](GUIA_RAPIDO.md#usar-uma-chave-pessoal).
- **Serviço do servidor** permite escolher os provedores configurados pela organização. Se necessário, peça o código de acesso ao administrador.

O [guia rápido](GUIA_RAPIDO.md#assistente-de-tradução) explica a tradução de intervalos, os custos e a revisão. Antes de partilhar o livro, tenha em conta que a folha oculta `_translation_log` pode conter o texto original e as traduções.

## Excel para a Web

Quando a organização permitir o carregamento de suplementos, abra um livro no navegador e escolha **Home → Add-ins → More Add-ins → My Add-ins → Upload My Add-in**. Seleccione `manifest.production.xml` e clique em **Upload**. Abra o painel pelo separador **Home**. A partilha do Windows é dispensável neste percurso.

## Problemas comuns

| Sintoma | O que verificar |
| --- | --- |
| O instalador pede para fechar o Excel | Guarde os livros e saia do Excel normalmente. Aguarde que termine e volte a executar o instalador. |
| O script ou o manifesto não foi encontrado | Extraia todo o ZIP. Execute o instalador a partir da pasta extraída. |
| A partilha `OfficeAddins` já aponta para outra pasta | Mantenha a partilha existente. Peça ao administrador um catálogo autorizado e siga a instalação manual. |
| A opção **Shared Folder** não aparece | Teste o caminho de rede no Explorador, confirme **Show in Menu** na conta que usa o Excel e reinicie o Excel. Se a política bloquear a opção, contacte o administrador. |
| O painel mostra “Sorry, we can’t load the add-in” | Verifique o [estado do serviço](https://xlsform-ai-translator.onrender.com/api/health), aguarde a resposta e reabra o painel. Confirme que instalou `manifest.production.xml`. |
| O Excel tenta contactar `localhost` | Adicionou a versão de desenvolvimento. Abra o suplemento do catálogo de produção num livro normal. |
| O painel abre, mas o provedor recusa o pedido | Consulte [Resolver erros](GUIA_RAPIDO.md#resolver-erros) para distinguir credenciais, facturação e quotas. |

## Actualizações

Quando só o painel ou o servidor muda, feche e reabra o painel após a publicação no Render. Se o manifesto mudar, obtenha o pacote actualizado e volte a executar o instalador ou actualize o XML no catálogo manual. Para uma instalação institucional, contacte o administrador.

Se a versão antiga persistir, guarde o trabalho e reinicie o Excel. Como último recurso, nas definições de **Trusted Add-in Catalogs**, procure a opção de limpar a cache dos suplementos Web no próximo arranque. Esta opção pode afectar outros suplementos. Antes de a utilizar, confirme que consegue voltar a configurar as suas credenciais.
