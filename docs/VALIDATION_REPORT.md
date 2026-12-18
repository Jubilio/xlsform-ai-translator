# Relatório de validação — versão 1.0.0

Data: 21 de Julho de 2026

## Verificações concluídas

- `npm install`: concluído.
- `npm run typecheck`: concluído sem erros TypeScript.
- `npm test`: 2 ficheiros de teste e 3 testes aprovados.
- `npm run build:client`: compilação Webpack concluída.
- `npm run build:server`: compilação do backend concluída.
- `GET /api/health`: resposta correcta.
- `POST /api/translate` com provedor `mock`: resposta correcta e IDs preservados.
- Teste integrado `https://localhost:3000/api/health` através do proxy do Add-in: concluído.
- `manifest.xml`: XML bem formado.
- `examples/sample-xlsform.xlsx`: criado e inspeccionado sem erros de fórmula.

## Validação remota do manifesto

O comando abaixo está configurado:

```bash
npm run validate:manifest
```

Durante a preparação do pacote, o serviço remoto `validationgateway.omex.office.net` não pôde ser alcançado por restrição de DNS/rede do ambiente de execução. Por isso, a validação remota deve ser repetida num computador com acesso à Internet antes da implantação institucional.

## Teste ainda necessário no computador do utilizador

- Abrir o painel dentro do Excel desktop ou Excel para a Web.
- Confirmar a confiança do certificado HTTPS local.
- Fazer o sideload do manifesto.
- Testar com uma cópia de um XLSForm real antes de utilizar em produção.
## Recuperar de uma falha da OpenAI no Excel para Windows

Use uma cópia de `examples/sample-xlsform.xlsx` e uma sessão de teste sem chaves pessoais. Este cenário pressupõe um servidor de teste que devolva `BILLING` para a OpenAI. Uma conta com créditos pode efectuar uma tradução paga. Não provoque a falha alterando a facturação.

1. Escolha inglês e português, marque survey e choices e analise. O exemplo tem 17 textos e 8 células ignoradas.
2. Em Configurar, abra OpenAI, outros serviços e demonstração, seleccione OpenAI e avance. Mantenha o glossário humanitário activo.
3. Clique em Traduzir. Se a chave do servidor falhar, confirme que o erro identifica a conta do servidor e que não aparece uma ligação para a facturação pessoal.
4. Clique em Continuar grátis com MyMemory. Antes de confirmar, confira o aviso de privacidade e o custo zero. O resumo deve mostrar 5 correspondências do glossário e 12 textos pendentes. Não deve ser necessário repetir a análise.
5. Clique em Traduzir, reveja as propostas e verifique a variável `${respondent_name}`, o HTML e a quebra de linha literal `\n`. A tradução pode variar.
6. Aplique e guarde. Compare os dados originais das três folhas, as larguras das novas colunas e as 17 linhas do registo oculto `_translation_log`. A coluna provider deve conter 12 valores `mymemory` e 5 valores `glossary`.

Para um pedido acima de 5.000 caracteres pendentes, a transição para MyMemory deve voltar à configuração e retirar o pedido pago do ecrã. Não deve ocorrer uma segunda chamada à OpenAI.
