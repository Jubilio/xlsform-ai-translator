import "./taskpane.css";
import { estimate, parseGlossary, prepare, remember, type Memory } from "../services/assistant";
import { saveKey, unlockKey, hasSavedKey, deleteSavedKey } from "../services/key-vault";
import { getProviderCatalog, translateBatch, TranslationFailure } from "../services/api.service";
import {
  addLanguagesToXLSForm,
  applyTranslationPlan,
  collectSelectionPlan,
  collectXLSFormPlan,
  createXLSFormTemplate
} from "../services/excel.service";
import { validateTranslation, unsafeTranslation } from "../services/validation.service";
import { readReferenceXLSForm } from "../services/reference-file.service";
import { validateXLSFormAgainstReference } from "../services/xlsform-validation.service";
import {
  readCurrentXLSForm,
  selectValidationIssue,
  writeValidationReport
} from "../services/validation-excel.service";
import { getBuiltInGlossary } from "../utils/glossary";
import { restoreText } from "../utils/protection";
import { createTranslationBatches } from "../utils/batching";
import type {
  LanguageOption,
  ProviderName,
  TranslationPlan,
  TranslationRequest,
  TranslationResponse,
  ValidationCheck,
  XLSFormValidationIssue
} from "../types";
import { LLM_PROVIDERS, SERVER_PROVIDERS } from "../types";
import { PROVIDER_GROUPS, PROVIDER_LABELS } from "../utils/providers";

const LANGUAGES: LanguageOption[] = [
  { name: "English", code: "en", headerName: "English" },
  { name: "Portuguese", code: "pt", headerName: "Portuguese" },
  { name: "French", code: "fr", headerName: "French" },
  { name: "Arabic", code: "ar", headerName: "Arabic" },
  { name: "Spanish", code: "es", headerName: "Spanish" },
  { name: "Swahili", code: "sw", headerName: "Swahili" }
];
const AUTO_LANGUAGE: LanguageOption = {
  name: "Detect automatically",
  code: "auto",
  headerName: ""
};

type InterfaceLanguage = "pt" | "en";
type TranslationDictionary = Record<string, string>;

const STORAGE_KEY = "xlsform-translator-interface-language";
const BATCH_SIZE = 30;
const BATCH_CHARACTER_LIMIT = 4500;

const I18N: Record<InterfaceLanguage, TranslationDictionary> = {
  pt: {
    tagline: "Traduza labels e hints sem alterar a lógica do formulário.",
    settingsTitle: "Configurações",
    interfaceLanguage: "Idioma da interface",
    languageSaved: "A preferência é guardada neste dispositivo.",
    officeWarning: "Abra este painel dentro do Microsoft Excel.",
    languagesTitle: "Idiomas",
    analyse: "Escolher",
    configure: "Configurar",
    translate: "Traduzir",
    review: "Rever",
    custom: "Glossário personalizado · um par por linha",
    termHelp: "Use original = tradução. Correspondências exactas são locais. Os modelos de IA recebem os restantes termos como orientação; nos outros serviços ficam protegidos.",
    memory: "Reutilizar traduções aprovadas nesta sessão",
    forget: "Limpar memória da sessão",
    forgot: "Memória limpa.",
    serviceLegend: "Como quer traduzir?",
    freeTitle: "Grátis · MyMemory",
    serverTitle: "Serviço do servidor",
    serverHint: "Usa as chaves configuradas pelo administrador. Nada é cobrado na sua conta.",
    personalTitle: "A minha chave",
    personalHint: "Use a sua conta num serviço de IA ou de tradução. A sua conta paga a utilização.",
    personalInput: "Chave de API",
    personalRoute: "O servidor encaminha o pedido a {provider} usando apenas a sua chave, sem a guardar.",
    groupAI: "Modelos de IA · seguem glossário e variante",
    groupMachine: "Tradução automática",
    groupTest: "Teste",
    demoProvider: "Demonstração sem API",
    defaultTag: "padrão",
    serverNone: "O servidor não tem provedores configurados. Escolha «A minha chave» ou a demonstração.",
    serverUnknown: "Não foi possível obter a lista do servidor. São mostrados todos os provedores.",
    compatibleProvider: "Compatível OpenAI (OpenRouter, Mistral, Ollama…)",
    azureRegion: "Região do Azure",
    missingRegion: "Introduza a região do Azure.",
    storageTitle: "Guardar ou desbloquear neste dispositivo",
    storageHelp: "Crie uma senha diferente da chave. Ao reabrir o suplemento, use a senha para desbloquear a cópia cifrada. Se a perder, apague a cópia e guarde a chave de novo.",
    passwordLabel: "Senha local (mínimo 12 caracteres)",
    saveLocal: "Guardar chave", unlockLocal: "Desbloquear chave", deleteLocal: "Apagar chave guardada",
    savedLocal: "Chave cifrada e guardada neste dispositivo.",
    unlocked: "Chave desbloqueada.", removed: "Chave removida.",
    storageFail: "Não foi possível guardar. Verifique a senha e o armazenamento local.",
    unlockFail: "Verifique a senha e tente desbloquear novamente.",
    deleteFail: "Não foi possível apagar a chave.",
    testCost: "O teste traduz apenas «Water», sem dados do Excel. Pode ter um pequeno custo.",
    testKey: "Testar chave", testingKey: "A testar a chave…", testOK: "Teste concluído. {provider} traduziu com a sua chave.",
    testFail: "Não foi possível validar a resposta de {provider}.",
    personalStart: "Continuar com a minha chave", missingKey: "Introduza ou desbloqueie a sua chave.",
    startFree: "Continuar grátis com MyMemory",
    freeHint: "Sem chave. Reveja o resumo antes de enviar. Não use dados confidenciais.",
    extraOptions: "Glossário, memória e variante",
    optionalCost: "Calcular custo (opcional)",
    changeKey: "Configurar chave pessoal",
    resume: "Voltar à tradução",
    keyRoute: "O serviço usa primeiro a chave do servidor. Se falhar, pode usar a chave pessoal desta sessão e gerar custos na sua conta.",
    billing: "Consultar facturação da API OpenAI",
    prepare: "Continuar",
    back: "Voltar",
    duplicates: "Textos repetidos",
    outRate: "USD por milhão de tokens de saída",
    inRate: "USD por milhão de tokens de entrada",
    charRate: "USD por milhão de caracteres",
    issuesOnly: "Mostrar apenas avisos e bloqueios",
    analysis: "{cells} células · {skip} ignoradas\n{unique} textos distintos · {dup} repetições",
    stats: "{hits} da memória · {matches} do glossário\nTextos para o provedor · {count} ({chars} car.)",
    basis: "Introduza a tarifa do seu plano. Exclui descontos, franquias e impostos.",
    tokens: "Aproximação de {input} tokens de entrada e {output} de saída. Assume 4 caracteres por token, com margem para instruções. A factura pode variar.",
    cost: "Custo estimado · {amount}",
    unknown: "Tarifa em falta ou inválida. Pode continuar sem estimativa.",
    invalidTerm: "Verifique a linha {line} do glossário. Use um par único e preserve as variáveis.",
    quality: "{clean} sem avisos · {warn} a rever · {blocked} bloqueadas",
    serverFail: "Não foi possível identificar o provedor. Escolha um serviço na configuração.",
    changed: "O formulário ou a selecção mudou. Volte ao primeiro passo antes de aplicar.",
    confirmDiscard: "Descartar",
    keep: "Continuar a rever",
    discard: "Descartar esta revisão e voltar ao início?",
    local: "Tradução local",
    nextReview: "Rever e aplicar",
    selectionMode: "Selecção",
    formHelp: "Traduza as colunas das folhas escolhidas.",
    selectionHelp: "As traduções serão escritas nas colunas à direita da selecção.",
    swap: "Inverter idiomas",
    tools: "Ferramentas XLSForm",
    reviewError: "Corrija os campos vazios ou os elementos protegidos antes de aplicar.",
    source: "Origem",
    detectAutomatically: "Detectar automaticamente",
    target: "Destino",
    languageVariant: "Variante linguística",
    localeMozambique: "Português de Moçambique",
    localeNeutralPortuguese: "Português neutro",
    localeProfessional: "Neutra/profissional",
    provider: "Provedor",
    freeNotice: "Ao traduzir, envia os textos directamente ao MyMemory pela Internet. Não envie dados pessoais ou confidenciais. Limite anónimo de 5.000 caracteres por dia. A variante regional não é garantida.",
    freeSource: "O MyMemory requer um idioma de origem. Volte ao primeiro passo e escolha o idioma.",
    freeLimit: "O pedido excede 5.000 caracteres. Seleccione menos células ou escolha outro provedor.",
    xlsformOptions: "Opções XLSForm",
    useGlossary: "Usar glossário humanitário",
    overwriteExisting: "Substituir traduções existentes",
    formTitleHint: "O form_title só é traduzido com “Substituir traduções existentes”, porque substitui o título original.",
    translateSelection: "Traduzir selecção",
    translateXlsform: "Traduzir XLSForm",
    analyseStructure: "Analisar estrutura",
    referenceValidator: "Comparar com referência",
    referenceTitle: "Comparar com referência",
    referenceIntro: "Compare o livro aberto com um XLSForm canónico. Conteúdo adicional é permitido.",
    referenceFile: "XLSForm de referência",
    validationChecks: "Verificações",
    checkQuestionNames: "Perguntas obrigatórias",
    checkListNames: "Listas definidas",
    checkSurveyLists: "Listas utilizadas no survey",
    checkChoices: "Opções das listas",
    checkQuestionTypes: "Tipo e lista por pergunta",
    passingLists: "Listas ignoradas na comparação de opções",
    passingListsPlaceholder: "admin1, admin2, enumerators",
    compareNow: "Comparar agora",
    exportReport: "Guardar relatório",
    idemAttribution: "Modelo de comparação inspirado no pacote idem (IMPACT Initiatives, licença MIT).",
    validationResults: "Resultado da validação",
    selectReferenceFile: "Seleccione um ficheiro XLSForm de referência (.xlsx).",
    readingReference: "A ler o formulário de referência…",
    comparingForms: "A comparar os formulários…",
    validationClean: "Nenhum problema encontrado. O formulário actual cumpre a referência.",
    validationSummary: "{count} problemas encontrados; {errors} erros.",
    reportSaved: "Relatório guardado na folha _validation_report.",
    severityError: "Erro",
    templateBuilder: "Criar modelo XLSForm",
    templateTitle: "Criar modelo XLSForm",
    templateIntro: "Crie as folhas e cabeçalhos ou adicione idiomas sem substituir dados.",
    primaryLanguage: "Idioma principal",
    headerFormat: "Formato dos cabeçalhos",
    headerNameCode: "Nome + código",
    headerNameOnly: "Apenas nome",
    templateLanguages: "Idiomas do modelo",
    formTitle: "Título do formulário",
    formId: "ID do formulário",
    createTemplate: "Criar modelo",
    addLanguages: "Adicionar idiomas",
    creatingTemplate: "A criar o modelo XLSForm…",
    addingLanguages: "A adicionar idiomas…",
    templateCreated: "Modelo XLSForm criado com sucesso.",
    languagesAdded: "Idiomas adicionados com sucesso.",
    sheetsCreated: "Folhas criadas: {sheets}.",
    columnsAdded: "{count} cabeçalhos adicionados.",
    columnsSkipped: "{count} cabeçalhos existentes foram preservados.",
    invalidFormTitle: "Introduza o título do formulário.",
    invalidFormId: "O ID deve conter apenas letras, números, hífen e sublinhado, sem espaços.",
    preparing: "A preparar…",
    previewTitle: "Pré-visualização",
    applyTranslations: "Aplicar traduções",
    resultTitle: "Resultado",
    developedBy: "Desenvolvido por",
    settingsButton: "Configurações",
    close: "Fechar",
    invalidElement: "Elemento não encontrado: {id}",
    invalidLanguage: "Idioma inválido.",
    selectDifferentLanguages: "Seleccione idiomas diferentes.",
    automaticXlsformSource: "Para traduzir um XLSForm completo, seleccione o idioma correspondente às colunas de origem. A detecção automática está disponível para Traduzir selecção.",
    noEligibleCells: "Não foram encontradas células elegíveis para tradução.",
    translating: "A traduzir…",
    providerMissingTranslation: "O provedor não devolveu esta tradução.",
    partialSaved: "{done} de {total} textos já traduzidos ficam guardados. Carregue em Traduzir para continuar só com os restantes.",
    retrying: "A tentar de novo ({attempt}/{max})…",
    couldNotRestore: "Não foi possível repor: {items}",
    translationComplete: "Tradução concluída.",
    previewSummary: "{translations} traduções; {skipped} células ignoradas; {warnings} com aviso.",
    translationLabel: "Tradução",
    noPreparedTranslation: "Não existe uma tradução preparada.",
    writingExcel: "A escrever no Excel…",
    appliedSuccessfully: "Aplicado com sucesso.",
    translatedCells: "{count} células traduzidas.",
    skippedCells: "{count} células ignoradas.",
    warningsLogged: "{count} traduções com avisos registados.",
    logUpdated: "Foi actualizado o registo oculto <code>_translation_log</code>.",
    readingSelection: "A ler a selecção…",
    error: "Erro",
    selectSheet: "Seleccione pelo menos uma folha.",
    analysingXlsform: "A analisar o XLSForm…",
    structureAnalysed: "Estrutura analisada.",
    languageColumns: "{count} colunas de idioma reconhecidas.",
    targetColumns: "{count} colunas de destino seriam criadas.",
    readyCells: "{count} células estão prontas para tradução.",
    wouldSkipCells: "{count} células seriam ignoradas.",
    languageEnglish: "Inglês",
    languagePortuguese: "Português",
    languageFrench: "Francês",
    languageArabic: "Árabe",
    languageSpanish: "Espanhol",
    languageSwahili: "Suaíli",
    warningMissingProtected: "Elementos protegidos ausentes: {items}",
    warningAddedProtected: "Elementos protegidos adicionais: {items}",
    warningEmpty: "A tradução está vazia.",
    warningSame: "A tradução é igual ao texto original."
  },
  en: {
    tagline: "Translate labels and hints without changing the form logic.",
    settingsTitle: "Settings",
    interfaceLanguage: "Interface language",
    languageSaved: "This preference is saved on this device.",
    officeWarning: "Open this panel inside Microsoft Excel.",
    languagesTitle: "Languages",
    analyse: "Choose",
    configure: "Configure",
    translate: "Translate",
    review: "Review",
    custom: "Custom glossary · one pair per line",
    termHelp: "Use original = translation. Exact matches stay local. AI models receive the other terms as guidance; other services keep them protected.",
    memory: "Reuse approved translations in this session",
    forget: "Clear session memory",
    forgot: "Memory cleared.",
    serviceLegend: "How do you want to translate?",
    freeTitle: "Free · MyMemory",
    serverTitle: "Server service",
    serverHint: "Uses the keys set up by the administrator. Nothing is charged to your account.",
    personalTitle: "My own key",
    personalHint: "Use your account with an AI or translation service. Your account pays for usage.",
    personalInput: "API key",
    personalRoute: "The server forwards requests to {provider} using only your key, without storing it.",
    groupAI: "AI models · follow glossary and style",
    groupMachine: "Machine translation",
    groupTest: "Test",
    demoProvider: "Demo without API",
    defaultTag: "default",
    serverNone: "The server has no providers set up. Choose “My own key” or the demo.",
    serverUnknown: "Could not load the server's list. All providers are shown.",
    compatibleProvider: "OpenAI-compatible (OpenRouter, Mistral, Ollama…)",
    azureRegion: "Azure region",
    missingRegion: "Enter the Azure region.",
    storageTitle: "Save or unlock on this device",
    storageHelp: "Choose a password different from your key. Unlock the encrypted copy with this password when reopening the add-in. If lost, delete the copy and save your key again.",
    passwordLabel: "Local password (at least 12 characters)",
    saveLocal: "Save key", unlockLocal: "Unlock key", deleteLocal: "Delete saved key",
    savedLocal: "Key encrypted and saved on this device.",
    unlocked: "Key unlocked.", removed: "Key removed.",
    storageFail: "Could not save. Check your password and local storage.",
    unlockFail: "Check your password and try unlocking again.",
    deleteFail: "Could not delete the key.",
    testCost: "The test translates only “Water” without Excel data. A small charge may apply.",
    testKey: "Test key", testingKey: "Testing key…", testOK: "Test passed. {provider} translated using your key.",
    testFail: "Could not validate the response from {provider}.",
    personalStart: "Continue with my key", missingKey: "Enter or unlock your key.",
    startFree: "Continue free with MyMemory",
    freeHint: "No key needed. Review before sending. Do not use confidential data.",
    extraOptions: "Glossary, memory and language style",
    optionalCost: "Estimate cost (optional)",
    changeKey: "Configure personal key",
    resume: "Return to translation",
    keyRoute: "The server key is tried first. If it fails, the personal key for this session may be used and charged.",
    billing: "Check OpenAI API billing",
    prepare: "Continue",
    back: "Back",
    duplicates: "Repeated texts",
    outRate: "USD per million output tokens",
    inRate: "USD per million input tokens",
    charRate: "USD per million characters",
    issuesOnly: "Show warnings and blockers only",
    analysis: "{cells} cells · {skip} skipped\n{unique} distinct texts · {dup} repeats",
    stats: "{hits} from memory · {matches} from glossary\nTexts for provider · {count} ({chars} chars)",
    basis: "Enter your plan rate. Excludes discounts, allowances and taxes.",
    tokens: "Roughly {input} input and {output} output tokens. Assumes 4 characters per token with an allowance for instructions. Actual charges may vary.",
    cost: "Estimated cost · {amount}",
    unknown: "Missing or invalid rate. You can continue without an estimate.",
    invalidTerm: "Check glossary line {line}. Use a unique pair and preserve variables.",
    quality: "{clean} clear · {warn} to review · {blocked} blocked",
    serverFail: "Could not identify the provider. Choose a service in configuration.",
    changed: "The form or selection changed. Go back to the first step before applying.",
    confirmDiscard: "Discard",
    keep: "Keep reviewing",
    discard: "Discard this review and start over?",
    local: "Local translation",
    nextReview: "Review and apply",
    selectionMode: "Selection",
    formHelp: "Translate columns in the selected sheets.",
    selectionHelp: "Translations will be written to the columns to the right of the selection.",
    swap: "Swap languages",
    tools: "XLSForm tools",
    reviewError: "Fix empty translations or protected elements before applying.",
    source: "Source",
    detectAutomatically: "Detect automatically",
    target: "Target",
    languageVariant: "Language variant",
    localeMozambique: "Mozambican Portuguese",
    localeNeutralPortuguese: "Neutral Portuguese",
    localeProfessional: "Neutral/professional",
    provider: "Provider",
    freeNotice: "Translating sends text directly to MyMemory online. Do not send personal or confidential data. Anonymous limit of 5,000 characters per day. Regional variants are not guaranteed.",
    freeSource: "MyMemory needs a source language. Go back to the first step and select one.",
    freeLimit: "Over 5,000 characters. Select fewer cells or choose another provider.",
    xlsformOptions: "XLSForm options",
    useGlossary: "Use humanitarian glossary",
    overwriteExisting: "Replace existing translations",
    formTitleHint: "form_title is only translated with “Replace existing translations”, because it replaces the original title.",
    translateSelection: "Translate selection",
    translateXlsform: "Translate XLSForm",
    analyseStructure: "Analyse structure",
    referenceValidator: "Compare with reference",
    referenceTitle: "Compare with reference",
    referenceIntro: "Compare the open workbook with a canonical XLSForm. Additional content is allowed.",
    referenceFile: "Reference XLSForm",
    validationChecks: "Checks",
    checkQuestionNames: "Required questions",
    checkListNames: "Defined lists",
    checkSurveyLists: "Lists referenced in survey",
    checkChoices: "Choice options",
    checkQuestionTypes: "Type and list per question",
    passingLists: "Lists excluded from option comparison",
    passingListsPlaceholder: "admin1, admin2, enumerators",
    compareNow: "Compare now",
    exportReport: "Save report",
    idemAttribution: "Comparison model inspired by the idem package (IMPACT Initiatives, MIT licence).",
    validationResults: "Validation result",
    selectReferenceFile: "Select a reference XLSForm file (.xlsx).",
    readingReference: "Reading the reference form…",
    comparingForms: "Comparing forms…",
    validationClean: "No issues found. The current form complies with the reference.",
    validationSummary: "{count} issues found; {errors} errors.",
    reportSaved: "Report saved to the _validation_report worksheet.",
    severityError: "Error",
    templateBuilder: "Create XLSForm template",
    templateTitle: "Create XLSForm template",
    templateIntro: "Create worksheets and headers or add languages without replacing data.",
    primaryLanguage: "Primary language",
    headerFormat: "Header format",
    headerNameCode: "Name + code",
    headerNameOnly: "Name only",
    templateLanguages: "Template languages",
    formTitle: "Form title",
    formId: "Form ID",
    createTemplate: "Create template",
    addLanguages: "Add languages",
    creatingTemplate: "Creating XLSForm template…",
    addingLanguages: "Adding languages…",
    templateCreated: "XLSForm template created successfully.",
    languagesAdded: "Languages added successfully.",
    sheetsCreated: "Worksheets created: {sheets}.",
    columnsAdded: "{count} headers added.",
    columnsSkipped: "{count} existing headers were preserved.",
    invalidFormTitle: "Enter the form title.",
    invalidFormId: "The ID may contain only letters, numbers, hyphens, and underscores, with no spaces.",
    preparing: "Preparing…",
    previewTitle: "Preview",
    applyTranslations: "Apply translations",
    resultTitle: "Result",
    developedBy: "Developed by",
    settingsButton: "Settings",
    close: "Close",
    invalidElement: "Element not found: {id}",
    invalidLanguage: "Invalid language.",
    selectDifferentLanguages: "Select two different languages.",
    automaticXlsformSource: "To translate a complete XLSForm, select the language that identifies the source columns. Automatic detection is available for Translate selection.",
    noEligibleCells: "No eligible cells were found for translation.",
    translating: "Translating…",
    providerMissingTranslation: "The provider did not return this translation.",
    partialSaved: "{done} of {total} texts already translated are kept. Press Translate to continue with the rest only.",
    retrying: "Retrying ({attempt}/{max})…",
    couldNotRestore: "Could not restore: {items}",
    translationComplete: "Translation completed.",
    previewSummary: "{translations} translations; {skipped} cells skipped; {warnings} with warnings.",
    translationLabel: "Translation",
    noPreparedTranslation: "There is no prepared translation.",
    writingExcel: "Writing to Excel…",
    appliedSuccessfully: "Applied successfully.",
    translatedCells: "{count} cells translated.",
    skippedCells: "{count} cells skipped.",
    warningsLogged: "{count} translations with recorded warnings.",
    logUpdated: "The hidden <code>_translation_log</code> was updated.",
    readingSelection: "Reading the selection…",
    error: "Error",
    selectSheet: "Select at least one worksheet.",
    analysingXlsform: "Analysing the XLSForm…",
    structureAnalysed: "Structure analysed.",
    languageColumns: "{count} language columns recognised.",
    targetColumns: "{count} target columns would be created.",
    readyCells: "{count} cells are ready for translation.",
    wouldSkipCells: "{count} cells would be skipped.",
    languageEnglish: "English",
    languagePortuguese: "Portuguese",
    languageFrench: "French",
    languageArabic: "Arabic",
    languageSpanish: "Spanish",
    languageSwahili: "Swahili",
    warningMissingProtected: "Missing protected elements: {items}",
    warningAddedProtected: "Additional protected elements: {items}",
    warningEmpty: "The translation is empty.",
    warningSame: "The translation is identical to the original text."
  }
};

let interfaceLanguage: InterfaceLanguage = readStoredLanguage();
let currentPlan: TranslationPlan | null = null;
let currentProvider = "";
let currentValidationIssues: XLSFormValidationIssue[] | null = null;

function readStoredLanguage(): InterfaceLanguage {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "pt" || stored === "en") return stored;
  } catch {
    // Storage can be unavailable in restrictive Office environments.
  }
  return navigator.language.toLowerCase().startsWith("pt") ? "pt" : "en";
}

function saveLanguage(language: InterfaceLanguage): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // The interface still changes for the current session.
  }
}

function t(key: string, values: Record<string, string | number> = {}): string {
  const template = I18N[interfaceLanguage][key] ?? I18N.pt[key] ?? key;
  return Object.entries(values).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template
  );
}

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(t("invalidElement", { id }));
  return found as T;
}

function selectedLanguage(selectId: string): LanguageOption {
  const code = element<HTMLSelectElement>(selectId).value;
  const language = [AUTO_LANGUAGE, ...LANGUAGES].find((item) => item.code === code);
  if (!language) throw new Error(t("invalidLanguage"));
  return language;
}

function languageDisplayName(code: string): string {
  const keys: Record<string, string> = {
    en: "languageEnglish",
    pt: "languagePortuguese",
    fr: "languageFrench",
    ar: "languageArabic",
    es: "languageSpanish",
    sw: "languageSwahili"
  };
  return t(keys[code] ?? code);
}

function populateLanguages(): void {
  const source = element<HTMLSelectElement>("source-language");
  const target = element<HTMLSelectElement>("target-language");
  const sourceValue = source.value || "en";
  const targetValue = target.value || "pt";
  source.replaceChildren();
  target.replaceChildren();
  source.add(new Option(t("detectAutomatically"), AUTO_LANGUAGE.code));
  for (const language of LANGUAGES) {
    source.add(new Option(languageDisplayName(language.code), language.code));
    target.add(new Option(languageDisplayName(language.code), language.code));
  }
  source.value = sourceValue;
  target.value = targetValue;
}

function populateTemplateLanguages(): void {
  const primary = element<HTMLSelectElement>("template-primary-language");
  const primaryValue = primary.value || "pt";
  primary.replaceChildren();
  for (const language of LANGUAGES) {
    primary.add(new Option(languageDisplayName(language.code), language.code));
  }
  primary.value = LANGUAGES.some((language) => language.code === primaryValue)
    ? primaryValue
    : "pt";

  const options = element("template-language-options");
  options.replaceChildren();
  for (const language of LANGUAGES) {
    const label = document.createElement("label");
    label.className = "check";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = `template-language-${language.code}`;
    checkbox.value = language.code;
    checkbox.checked = language.code === "pt" || language.code === "en";
    const text = document.createElement("span");
    text.textContent = languageDisplayName(language.code);
    label.append(checkbox, text);
    options.appendChild(label);
  }
  updateTemplatePrimaryLanguage();
}

function updateTemplatePrimaryLanguage(): void {
  const primaryCode = element<HTMLSelectElement>("template-primary-language").value;
  for (const language of LANGUAGES) {
    const checkbox = element<HTMLInputElement>(`template-language-${language.code}`);
    checkbox.disabled = language.code === primaryCode;
    if (checkbox.disabled) checkbox.checked = true;
  }
}

function applyInterfaceLanguage(language: InterfaceLanguage): void {
  interfaceLanguage = language;
  saveLanguage(language);
  document.documentElement.lang = language;

  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((node) => {
    const key = node.dataset.i18n;
    if (key) node.textContent = t(key);
  });
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[data-i18n-placeholder]").forEach((node) => {
    const key = node.dataset.i18nPlaceholder;
    if (key) node.placeholder = t(key);
  });
  renderProviderPickers();

  const settingsButton = element<HTMLButtonElement>("settings-button");
  settingsButton.title = t("settingsButton");
  settingsButton.setAttribute("aria-label", t("settingsButton"));

  for (const id of [
    "close-settings",
    "close-template-builder",
    "close-reference-validator",
    "close-validation-results",
    "clear-preview"
  ]) {
    const button = element<HTMLButtonElement>(id);
    button.title = t("close");
    button.setAttribute("aria-label", t("close"));
  }

  element<HTMLSelectElement>("interface-language").value = language;
  populateLanguages();
  refreshWorkflow();
  if (document.getElementById("template-primary-language")) populateTemplateLanguages();

  if (stage !== 1) step(stage);
  if (currentPlan && !element("preview-card").classList.contains("hidden")) {
    renderPreview(currentPlan);
  }
}

function toggleSettings(forceOpen?: boolean): void {
  const panel = element("settings-panel");
  const button = element<HTMLButtonElement>("settings-button");
  const shouldOpen = forceOpen ?? panel.classList.contains("hidden");
  panel.classList.toggle("hidden", !shouldOpen);
  panel.setAttribute("aria-hidden", String(!shouldOpen));
  button.setAttribute("aria-expanded", String(shouldOpen));
}

let selectionMode = false;
let busy = false;

function refreshWorkflow(): void {
  const source = element<HTMLSelectElement>("source-language");
  const target = element<HTMLSelectElement>("target-language");
  element("mode-description").hidden = !selectionMode;
  const auto = source.querySelector<HTMLOptionElement>('option[value="auto"]');
  if (auto) auto.disabled = !selectionMode;
  if (!selectionMode && source.value === "auto") source.value = target.value === "en" ? "pt" : "en";
  element("form-mode").setAttribute("aria-pressed", String(!selectionMode));
  element("selection-mode").setAttribute("aria-pressed", String(selectionMode));
  element("mode-description").textContent = t(selectionMode ? "selectionHelp" : "formHelp");
  element("sheets").classList.toggle("hidden", selectionMode);
  element("translate-selection").classList.toggle("hidden", !selectionMode);
  element("translate-xlsform").classList.toggle("hidden", selectionMode);
  element("locale-style").parentElement!.classList.toggle("hidden", target.value !== "pt");
  const swap = element<HTMLButtonElement>("swap");
  swap.title = t("swap");
  swap.setAttribute("aria-label", swap.title);
  swap.disabled = busy || source.value === "auto";
  const error = source.value === target.value ? t("selectDifferentLanguages")
    : !selectionMode && !document.querySelector("#sheets input:checked") ? t("selectSheet") : "";
  element("input-error").textContent = error;
  element<HTMLButtonElement>(selectionMode ? "translate-selection" : "translate-xlsform").disabled = busy || !!error;
}

function setBusy(isBusy: boolean): void {
  busy = isBusy;
  document.querySelectorAll<HTMLInputElement>("#recovery button, #workflow textarea, #workflow input, #workflow select, #workflow button, #preview-list textarea, #discard-review button, #clear-preview, #interface-language")
    .forEach(control => { control.disabled = busy; });
  for (const id of [
    "translate-selection",
    "translate-xlsform",
    "validate-xlsform",
    "apply-translations",
    "create-template",
    "add-template-languages",
    "compare-reference"
  ]) {
    const button = document.getElementById(id) as HTMLButtonElement | null;
    if (button) button.disabled = isBusy;
  }
  refreshWorkflow();
  if (currentPlan) {
    updateSummary(currentPlan);
  }
}

function toggleReferenceValidator(forceOpen?: boolean): void {
  const panel = element("reference-validator");
  const shouldOpen = forceOpen ?? panel.classList.contains("hidden");
  panel.classList.toggle("hidden", !shouldOpen);
  panel.setAttribute("aria-hidden", String(!shouldOpen));
}

function toggleTemplateBuilder(forceOpen?: boolean): void {
  const panel = element("template-builder");
  const shouldOpen = forceOpen ?? panel.classList.contains("hidden");
  panel.classList.toggle("hidden", !shouldOpen);
  panel.setAttribute("aria-hidden", String(!shouldOpen));
}

function selectedTemplateLanguages(): LanguageOption[] {
  const primaryCode = element<HTMLSelectElement>("template-primary-language").value;
  const selected = LANGUAGES.filter((language) =>
    element<HTMLInputElement>(`template-language-${language.code}`).checked
  );
  return [
    ...selected.filter((language) => language.code === primaryCode),
    ...selected.filter((language) => language.code !== primaryCode)
  ];
}

function templateInputs(): {
  languages: LanguageOption[];
  primaryLanguage: LanguageOption;
  headerStyle: "name" | "name-code";
  formTitle: string;
  formId: string;
} {
  const primaryLanguage = selectedLanguage("template-primary-language");
  const languages = selectedTemplateLanguages();
  const headerStyle = element<HTMLSelectElement>("template-header-style").value;
  const formTitle = element<HTMLInputElement>("template-form-title").value.trim();
  const formId = element<HTMLInputElement>("template-form-id").value.trim();
  if (!formTitle) throw new Error(t("invalidFormTitle"));
  if (!/^[A-Za-z0-9_-]+$/.test(formId)) throw new Error(t("invalidFormId"));
  return {
    languages,
    primaryLanguage,
    headerStyle: headerStyle === "name" ? "name" : "name-code",
    formTitle,
    formId
  };
}

async function handleCreateTemplate(): Promise<void> {
  setBusy(true);
  clearResult();
  try {
    const options = templateInputs();
    showProgress(t("creatingTemplate"), 0, 1);
    const result = await createXLSFormTemplate(options);
    showProgress(t("appliedSuccessfully"), 1, 1);
    showResult(
      `<strong>${t("templateCreated")}</strong><ul class="result-list">` +
      `<li>${t("sheetsCreated", { sheets: result.createdSheets.join(", ") || "survey, choices, settings" })}</li>` +
      `<li>${t("columnsAdded", { count: result.addedColumns })}</li></ul>`
    );
    window.setTimeout(hideProgress, 800);
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
  }
}

async function handleAddTemplateLanguages(): Promise<void> {
  setBusy(true);
  clearResult();
  try {
    const options = templateInputs();
    showProgress(t("addingLanguages"), 0, 1);
    const result = await addLanguagesToXLSForm(options.languages, options.headerStyle);
    showProgress(t("appliedSuccessfully"), 1, 1);
    showResult(
      `<strong>${t("languagesAdded")}</strong><ul class="result-list">` +
      `<li>${t("columnsAdded", { count: result.addedColumns })}</li>` +
      `<li>${t("columnsSkipped", { count: result.skippedColumns })}</li></ul>`
    );
    window.setTimeout(hideProgress, 800);
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
  }
}

function showProgress(text: string, done = 0, total = 1): void {
  element("progress-card").classList.remove("hidden");
  element("progress-text").textContent = text;
  element("progress-count").textContent = total > 1 ? `${done}/${total}` : "";
  const progress = element<HTMLProgressElement>("progress");
  progress.value = total > 0 ? Math.round((done / total) * 100) : 0;
}

function hideProgress(): void {
  element("progress-card").classList.add("hidden");
}

function showResult(html: string, isError = false): void {
  element("recovery").hidden = true;
  element("results-card").classList.remove("hidden");
  const message = element("results-message");
  message.className = isError ? "error" : "success";
  message.innerHTML = html;
  message.scrollIntoView({ block: "nearest" });
}

function clearResult(): void {
  element("results-card").classList.add("hidden");
  element("results-message").textContent = "";
}

function localizeWarning(warning: string): string {
  const mappings: Array<[string, string]> = [
    ["Elementos protegidos ausentes: ", "warningMissingProtected"],
    ["Elementos protegidos adicionais: ", "warningAddedProtected"]
  ];
  for (const [prefix, key] of mappings) {
    if (warning.startsWith(prefix)) return t(key, { items: warning.slice(prefix.length) });
  }
  if (warning === "Texto de demonstração sem tradução." && interfaceLanguage === "en") {
    return "Untranslated demo text.";
  }
  if (warning === "A tradução está vazia.") return t("warningEmpty");
  if (warning === "A tradução é igual ao texto original.") return t("warningSame");
  return warning;
}

const memory: Memory = new Map();
const dictionaries = new Map<string, string>();
const input = (id: string) => element<HTMLInputElement>(id);
let stage = 1;
let analysed: TranslationPlan | null = null;
let quote: Awaited<ReturnType<typeof makeQuote>> | null = null;
let direction = "";

type ServiceMode = "free" | "server" | "personal";
let chosenMode: ServiceMode | null = null;
let serverCatalog: Awaited<ReturnType<typeof getProviderCatalog>> = null;
let serverCatalogFailed = false;
// Personal keys typed in this session, one per provider, never written to the workbook.
const personalKeys = new Map<ProviderName, string>();

function providerLabel(name: ProviderName): string {
  if (name === "compatible") return t("compatibleProvider");
  if (name === "mock") return t("demoProvider");
  return PROVIDER_LABELS[name] ?? name;
}

function serviceMode(): ServiceMode {
  const value = document.querySelector<HTMLInputElement>('input[name="service-mode"]:checked')?.value;
  return value === "server" || value === "personal" ? value : "free";
}

function setServiceMode(mode: ServiceMode): void {
  const radio = document.querySelector<HTMLInputElement>(`input[name="service-mode"][value="${mode}"]`);
  if (radio) radio.checked = true;
  refreshServicePanels();
}

function refreshServicePanels(): void {
  const mode = serviceMode();
  element("server-panel").hidden = mode !== "server";
  element("personal-panel").hidden = mode !== "personal";
  document.querySelectorAll<HTMLLabelElement>(".service-option").forEach((option) => {
    option.classList.toggle("selected", Boolean(option.querySelector<HTMLInputElement>("input")?.checked));
  });
  refreshPersonalProvider();
}

function fillSelect(select: HTMLSelectElement, groups: Array<{ label: string; options: ProviderName[] }>, preferred: string[]): void {
  select.replaceChildren(...groups.filter((group) => group.options.length).map((group) => {
    const optgroup = document.createElement("optgroup");
    optgroup.label = group.label;
    for (const name of group.options) {
      const option = document.createElement("option");
      option.value = name;
      option.textContent = providerLabel(name)
        + (select.id === "provider" && serverCatalog?.defaultProvider === name ? ` · ${t("defaultTag")}` : "");
      optgroup.appendChild(option);
    }
    return optgroup;
  }));
  const values = new Set(Array.from(select.options, (option) => option.value));
  const match = preferred.find((value) => values.has(value));
  if (match) select.value = match;
}

function renderProviderPickers(): void {
  const personal = element<HTMLSelectElement>("personal-provider");
  fillSelect(personal, PROVIDER_GROUPS.map((group) => ({ label: t(group.label), options: [...group.providers] })),
    [personal.value, "openai"]);

  const server = element<HTMLSelectElement>("provider");
  const configured = serverCatalog
    ? new Set(serverCatalog.providers.filter((entry) => entry.configured).map((entry) => entry.name))
    : null;
  fillSelect(server, [
    ...PROVIDER_GROUPS.map((group) => ({
      label: t(group.label),
      options: group.providers.filter((name) => !configured || configured.has(name))
    })),
    { label: t("groupTest"), options: ["mock" as ProviderName] }
  ], [server.value, serverCatalog?.defaultProvider ?? ""]);
  const realProviders = Array.from(server.options).filter((option) => option.value !== "mock").length;
  element("server-status").textContent = serverCatalogFailed ? t("serverUnknown") : realProviders ? "" : t("serverNone");
  refreshPersonalProvider();
}

async function loadServerCatalog(): Promise<void> {
  const catalog = await getProviderCatalog();
  serverCatalog = catalog;
  serverCatalogFailed = !catalog;
  renderProviderPickers();
  const hasServerProvider = Array.from(element<HTMLSelectElement>("provider").options).some((option) => option.value !== "mock");
  // With automatic source detection MyMemory is unavailable, so steer to whatever can actually translate.
  if (!chosenMode && serviceMode() === "server" && !hasServerProvider) setServiceMode("personal");
}

function selectedPersonalProvider(): ProviderName {
  return (element<HTMLSelectElement>("personal-provider").value || "openai") as ProviderName;
}

function refreshPersonalProvider(): void {
  const provider = selectedPersonalProvider();
  element("personal-route").textContent = t("personalRoute", { provider: providerLabel(provider) });
  element("direct-region-row").hidden = provider !== "microsoft";
  const key = input("direct-key");
  if (key.dataset.provider !== provider) {
    key.dataset.provider = provider;
    key.value = personalKeys.get(provider) ?? "";
    element("key-result").textContent = "";
  }
}

function personalCredentials(provider: ProviderName): { apiKey: string; region?: string } {
  const apiKey = input("direct-key").value.trim();
  const region = input("direct-region").value.trim();
  return { apiKey, ...(provider === "microsoft" && region ? { region } : {}) };
}

function step(number: number): void {
  stage = number;
  ["scope", "config", "quote"].forEach((id, index) => {
    element(id).classList.toggle("hidden", number !== index + 1);
  });
  element("workflow").classList.toggle("hidden", number === 4);
  element("tools").classList.toggle("hidden", number !== 1);
  element("steps").querySelectorAll("li").forEach((li, index) => {
    if (number === index + 1) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  element("resume-translation").hidden = number !== 3;
  if (number === 1) {
    analysed = null;
    quote = null;
    element("repeat-list").replaceChildren();
    element("discard-review").hidden = true;
  }
  if (number === 2 && analysed) {
    const automatic = input("source-language").value === "auto";
    element("service-free").hidden = automatic;
    if (!chosenMode || (automatic && chosenMode === "free")) setServiceMode(automatic ? "server" : "free");
    else setServiceMode(chosenMode);
    void loadServerCatalog();
    const unique = new Set(analysed.jobs.map(job => job.original)).size;
    element("analysis").textContent = direction + "\n" + t("analysis", {
      cells: analysed.jobs.length, skip: analysed.skipped, unique, dup: analysed.jobs.length - unique
    });
  }
  if (number === 3 && quote) showQuote(quote);
  hideProgress();
  if (number !== 1) element("steps").scrollIntoView({ block: "start" });
}

function acceptAnalysis(plan: TranslationPlan): void {
  if (!plan.jobs.length) throw new Error(t("noEligibleCells"));
  analysed = plan;
  direction = input("source-language").value + " → " + input("target-language").value;
  input("terms").value = dictionaries.get(direction) ?? "";
  toggleTemplateBuilder(false);
  toggleReferenceValidator(false);
  element("validation-results-card").classList.add("hidden");
  step(2);
}

async function makeQuote(plan: TranslationPlan, mode: ServiceMode) {
  const source = selectedLanguage("source-language");
  const target = selectedLanguage("target-language");
  const personalOnly = mode === "personal";
  let provider: ProviderName = mode === "free" ? "mymemory"
    : (element<HTMLSelectElement>(personalOnly ? "personal-provider" : "provider").value || "mock") as ProviderName;
  const credentials = personalOnly ? personalCredentials(provider) : undefined;
  let custom: Record<string, string>;
  try {
    custom = parseGlossary(input("terms").value);
  } catch (error) {
    throw new Error(t("invalidTerm", { line: errorMessage(error) }));
  }
  if (provider === "auto") {
    const response = await fetch("/api/providers");
    if (!response.ok) throw new Error(t("serverFail"));
    const name = String((await response.json()).defaultProvider).toLowerCase();
    if (!SERVER_PROVIDERS.includes(name as ProviderName)) throw new Error(t("serverFail"));
    provider = name as ProviderName;
  }
  const builtIn = input("use-glossary").checked ? getBuiltInGlossary(source.code, target.code) : {};
  const glossary = { ...builtIn, ...(LLM_PROVIDERS.includes(provider) ? custom : {}) };
  const style = element<HTMLSelectElement>("locale-style");
  const localeStyle = target.code === "pt" ? style.value : style.options[2]?.value ?? "";
  const context = JSON.stringify([direction, provider, personalOnly, localeStyle, builtIn, custom]);
  const enabled = input("memory").checked;
  const free = provider === "mymemory";
  // LLM providers receive the glossary in their prompt; the others ignore it, so terms are locked as tokens.
  const terms = LLM_PROVIDERS.includes(provider) ? {} : { ...builtIn, ...custom };
  const prepared = prepare(plan.jobs, free ? { ...builtIn, ...custom } : custom, enabled ? memory.get(context) : undefined, terms);
  if (free && prepared.requests.length && source.code === "auto") throw new Error(t("freeSource"));
  if (free && prepared.characters > 5000) throw new Error(t("freeLimit"));
  const batches = createTranslationBatches(prepared.requests, free ? 3 : BATCH_SIZE, BATCH_CHARACTER_LIMIT);
  const payloadLength = batches.reduce((size, batch) => size + JSON.stringify({
    glossary, localeStyle, items: batch.map(job => ({ id: job.id, text: job.protectedText }))
  }).length, 0);
  const incoming = Math.ceil(payloadLength / 4) + batches.length * 200;
  const outgoing = Math.ceil(prepared.characters / 4) + prepared.requests.length * 16;
  const completed = new Set<number>();
  return { ...prepared, personalOnly, credentials, provider, source, target, glossary, localeStyle, context, enabled, batches, completed, incoming, outgoing };
}

function showQuote(data: NonNullable<typeof quote>): void {
  const { provider, requests, hits, matches, characters, incoming, outgoing } = data;
  if (input("rate").dataset.provider !== provider) {
    input("rate").dataset.provider = provider;
    input("rate").value = "";
    input("out-rate").value = "";
  }
  const tokens = LLM_PROVIDERS.includes(provider);
  const free = provider === "mock" || provider === "mymemory" || !requests.length;
  element("free-notice").hidden = provider !== "mymemory" || !requests.length;
  element("quote-title").textContent = requests.length
    ? [providerLabel(provider), ...(data.personalOnly ? [t("personalTitle")] : []), direction].join(" · ")
    : t("local");
  element("stats").textContent = t("stats", { hits, matches, count: requests.length, chars: characters });
  element("repetitions").hidden = !data.duplicates;
  const list = element("repeat-list");
  list.replaceChildren();
  for (const [text, jobs] of data.groups) {
    if (jobs.length < 2) continue;
    const li = document.createElement("li");
    li.textContent = jobs.length + " × " + text;
    list.appendChild(li);
  }
  element("prices").hidden = free;
  element("key-route").textContent = data.personalOnly ? t("personalRoute", { provider: providerLabel(provider) }) : t("keyRoute");
  element("key-route").hidden = free;
  element("out-label").hidden = !tokens;
  element("unit").textContent = t(tokens ? "inRate" : "charRate");
  element("basis").textContent = t("basis") + (tokens ? " " + t("tokens", { input: incoming, output: outgoing }) : "");
  element("send").textContent = t(requests.length ? "translate" : "nextReview");
  updateCost();
}

function updateCost(): void {
  if (!quote) return;
  const { provider, incoming, outgoing, characters } = quote;
  const rate = input("rate").value;
  const cost = provider === "mock" || provider === "mymemory" ? 0 : LLM_PROVIDERS.includes(provider)
    ? estimate(incoming, outgoing, rate, input("out-rate").value)
    : estimate(characters, 0, rate);
  element("cost").textContent = cost === null ? (element<HTMLDetailsElement>("prices").open ? t("unknown") : "") : t("cost", {
    amount: cost.toLocaleString(interfaceLanguage, { style: "currency", currency: "USD", maximumFractionDigits: 8 })
  });
}

async function runStage(action: () => Promise<void>): Promise<void> {
  setBusy(true);
  clearResult();
  try { await action(); }
  catch (error) { showError(error); }
  finally { setBusy(false); }
}

const RETRYABLE = new Set(["NETWORK", "UPSTREAM", "RATE_LIMIT", "TIMEOUT"]);
const RETRY_DELAYS_MS = [2000, 6000];

async function translateWithRetry(request: TranslationRequest): Promise<TranslationResponse> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await translateBatch(request);
    } catch (error) {
      const reason = error instanceof TranslationFailure ? error.payload.reason ?? "" : "";
      if (attempt >= RETRY_DELAYS_MS.length || !RETRYABLE.has(reason)) throw error;
      element("progress-text").textContent = t("retrying", { attempt: attempt + 1, max: RETRY_DELAYS_MS.length });
      await new Promise(resolve => window.setTimeout(resolve, RETRY_DELAYS_MS[attempt]));
    }
  }
}

async function translatePlan(plan: TranslationPlan, data: NonNullable<typeof quote>): Promise<void> {
  const { provider, source, target, glossary, localeStyle, batches, requests, completed } = data;
  const { tokenMaps } = data;
  // Batches finished in an earlier attempt of this quote are kept, so a retry only sends the rest.
  let translatedCount = batches.reduce((sum, batch, index) => sum + (completed.has(index) ? batch.length : 0), 0);
  if (!completed.size) currentProvider = "local";

  for (const [index, batch] of batches.entries()) {
    if (completed.has(index)) continue;
    showProgress(t("translating"), translatedCount, requests.length);
    if (provider === "mymemory") element("progress-card").scrollIntoView({ block: "nearest" });
    let response: TranslationResponse;
    try {
      response = await translateWithRetry({
        provider,
        ...(data.personalOnly && data.credentials ? { personalOnly: true, userCredentials: data.credentials } : {}),
        sourceLanguage: source.name,
        sourceCode: source.code,
        targetLanguage: target.name,
        targetCode: target.code,
        localeStyle,
        glossary,
        items: batch.map((job) => ({ id: job.id, text: job.protectedText || job.original }))
      });
    } catch (error) {
      if (translatedCount > 0 && error instanceof Error) {
        error.message += " " + t("partialSaved", { done: translatedCount, total: requests.length });
      }
      throw error;
    }
    currentProvider = response.model ? `${response.provider}/${response.model}` : response.provider;

    const byId = new Map(response.translations.map((item) => [item.id, item.text]));
    for (const job of batch) {
      translatedCount++;
      const rawTranslation = byId.get(job.id);
      if (typeof rawTranslation !== "string") {
        job.translated = "";
        job.warnings = [t("providerMissingTranslation")];
        continue;
      }
      const restored = restoreText(rawTranslation, tokenMaps.get(job.id) || {});
      job.translated = restored.text;
      job.warnings = validateTranslation(job.original, job.translated);
      if (restored.missing.length > 0) {
        job.warnings.push(t("couldNotRestore", { items: restored.missing.join(", ") }));
      }
    }
    completed.add(index);
  }

  for (const [text, group] of data.groups) {
    const first = group[0]!;
    const local = data.local.get(text);
    if (local !== undefined) {
      first.translated = local;
      first.warnings = validateTranslation(text, local);
    }
    for (const job of group.slice(1)) {
      job.localSource = first.localSource;
      job.translated = first.translated;
      job.warnings = [...first.warnings];
    }
  }
  currentPlan = plan;
  step(4);
  renderPreview(plan);
}

const blockedRows = new Set<number>();
const warningRows = new Set<number>();

function checkRow(job: TranslationPlan["jobs"][number], index: number): void {
  if (unsafeTranslation(job.original, job.translated)) blockedRows.add(index);
  else blockedRows.delete(index);
  if (job.warnings.length || blockedRows.has(index)) warningRows.add(index);
  else warningRows.delete(index);
}

function updateSummary(plan: TranslationPlan): void {
  const warningCount = warningRows.size;
  element("preview-summary").textContent = t("previewSummary", {
    translations: plan.jobs.length,
    skipped: plan.skipped,
    warnings: warningCount
  });

  const flagged = warningRows.size;
  element("quality").textContent = t("quality", {
    clean: plan.jobs.length - flagged, warn: flagged - blockedRows.size, blocked: blockedRows.size
  });
  const blocked = blockedRows.size > 0;
  element("review-error").textContent = blocked ? t("reviewError") : "";
  element<HTMLButtonElement>("apply-translations").disabled = busy || blocked;
}

function renderPreview(plan: TranslationPlan): void {
  const card = element("preview-card");
  const list = element("preview-list");
  list.replaceChildren();
  blockedRows.clear();
  warningRows.clear();
  plan.jobs.forEach((job, index) => {
    checkRow(job, index);
    const item = document.createElement("article");
    item.className = "preview-item";

    const address = document.createElement("div");
    address.className = "preview-address";
    address.textContent = job.id;

    const original = document.createElement("div");
    original.className = "preview-original";
    original.textContent = job.original;

    const label = document.createElement("label");
    label.textContent = t("translationLabel");
    const textarea = document.createElement("textarea");
    textarea.value = job.translated;
    const warnings = document.createElement("ul");
    warnings.className = "warning-list";
    const refreshWarnings = () => {
      item.classList.toggle("flagged", blockedRows.has(index) || warningRows.has(index));
      textarea.setAttribute("aria-invalid", String(blockedRows.has(index)));
      warnings.replaceChildren(...job.warnings.map(warning => {
        const li = document.createElement("li");
        li.textContent = localizeWarning(warning);
        return li;
      }));
    };
    textarea.addEventListener("input", () => {
      job.translated = textarea.value;
      job.warnings = validateTranslation(job.original, job.translated);
      checkRow(job, index);
      refreshWarnings();
      updateSummary(plan);
    });
    label.appendChild(textarea);

    refreshWarnings();
    item.append(address, original, label, warnings);
    list.appendChild(item);
  });
  updateSummary(plan);
  card.classList.remove("hidden");
  element("workflow").classList.add("hidden");
  element("steps").scrollIntoView({ block: "start" });
}

async function applyCurrentPlan(): Promise<void> {
  if (!currentPlan) throw new Error(t("noPreparedTranslation"));
  if (currentPlan.jobs.some(job => unsafeTranslation(job.original, job.translated))) {
    throw new Error(t("reviewError"));
  }
  clearResult();
  const source = selectedLanguage("source-language");
  const target = selectedLanguage("target-language");
  showProgress(t("writingExcel"), 0, 1);
  if (fingerprint(await readPlan()) !== fingerprint(currentPlan)) throw new Error(t("changed"));
  await applyTranslationPlan(currentPlan, {
    sourceLanguage: source.name,
    targetLanguage: target.name,
    provider: currentProvider || element<HTMLSelectElement>("provider").value
  });
  if (quote?.enabled) remember(memory, quote.context, currentPlan.jobs);
  showProgress(t("appliedSuccessfully"), 1, 1);
  const warningCount = currentPlan.jobs.filter((job) => job.warnings.length > 0).length;
  showResult(
    `<strong>${t("translatedCells", { count: currentPlan.jobs.length })}</strong>` +
    `<ul class="result-list"><li>${t("skippedCells", { count: currentPlan.skipped })}</li>` +
    `<li>${t("warningsLogged", { count: warningCount })}</li>` +
    `<li>${t("logUpdated")}</li></ul>`
  );
  clearPreview();
  hideProgress();
  element("results-card").scrollIntoView({ block: "nearest" });
}

function showError(error: unknown): void {
  hideProgress();
  showResult(`<strong>${t("error")}:</strong> ${escapeHtml(errorMessage(error))}`, true);
  if (stage === 3 && quote && error instanceof TranslationFailure && quote.provider !== "mock") {
    const canSwitch = quote.source.code !== "auto";
    const canEditKey = error.personal || error.payload.allowUserKey === true;
    element("free-retry").hidden = !canSwitch;
    element("change-key").hidden = !canEditKey;
    element("billing").hidden = !error.showBillingLink;
    element("recovery").hidden = !canSwitch && !canEditKey;
    element("results-card").scrollIntoView({ block: "nearest" });
  }
}

async function readPlan(): Promise<TranslationPlan> {
  if (selectionMode) return collectSelectionPlan(input("overwrite-existing").checked);
  const source = selectedLanguage("source-language");
  const target = selectedLanguage("target-language");
  const sheetNames = [
    element<HTMLInputElement>("sheet-survey").checked ? "survey" : "",
    element<HTMLInputElement>("sheet-choices").checked ? "choices" : "",
    element<HTMLInputElement>("sheet-settings").checked ? "settings" : ""
  ].filter(Boolean);
  if (sheetNames.length === 0) throw new Error(t("selectSheet"));
  if (source.code === "auto") throw new Error(t("automaticXlsformSource"));

  return collectXLSFormPlan({
    sheetNames,
    sourceHeaderLanguage: source.headerName,
    sourceLanguageCode: source.code,
    targetHeaderLanguage: target.headerName,
    targetLanguageCode: target.code,
    overwriteExisting: element<HTMLInputElement>("overwrite-existing").checked
  });
}

function fingerprint(plan: TranslationPlan): string {
  return JSON.stringify([plan.mode, plan.columns, plan.jobs.map(job => [
    job.id, job.original, job.sourceRowIndex, job.sourceColumnIndex, job.targetRowIndex, job.targetColumnIndex
  ])]);
}

function analyse(): Promise<void> {
  return runStage(async () => {
    showProgress(t(selectionMode ? "readingSelection" : "analysingXlsform"));
    acceptAnalysis(await readPlan());
  });
}

async function analyseXLSForm(): Promise<void> {
  setBusy(true);
  clearResult();
  try {
    const source = selectedLanguage("source-language");
    const target = selectedLanguage("target-language");
    const sheetNames = [
      element<HTMLInputElement>("sheet-survey").checked ? "survey" : "",
      element<HTMLInputElement>("sheet-choices").checked ? "choices" : "",
      element<HTMLInputElement>("sheet-settings").checked ? "settings" : ""
    ].filter(Boolean);
    if (sheetNames.length === 0) throw new Error(t("selectSheet"));
    if (source.code === "auto") throw new Error(t("automaticXlsformSource"));
    const plan = await collectXLSFormPlan({
      sheetNames,
      sourceHeaderLanguage: source.headerName,
      sourceLanguageCode: source.code,
      targetHeaderLanguage: target.headerName,
      targetLanguageCode: target.code,
      overwriteExisting: false
    });
    const newColumns = plan.columns.filter((column) => column.createTargetColumn).length;
    showResult(
      `<strong>${t("structureAnalysed")}</strong><ul class="result-list">` +
      `<li>${t("languageColumns", { count: plan.columns.length })}</li>` +
      `<li>${t("targetColumns", { count: newColumns })}</li>` +
      `<li>${t("readyCells", { count: plan.jobs.length })}</li>` +
      `<li>${t("wouldSkipCells", { count: plan.skipped })}</li></ul>`
    );
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
  }
}

function selectedValidationChecks(): ValidationCheck[] {
  const configured: Array<[string, ValidationCheck]> = [
    ["check-question-names", "question_names"],
    ["check-list-names", "list_names"],
    ["check-survey-list-names", "survey_list_names"],
    ["check-choices", "choices"],
    ["check-question-types", "question_types"]
  ];
  return [
    "structure",
    ...configured
      .filter(([id]) => element<HTMLInputElement>(id).checked)
      .map(([, check]) => check)
  ];
}

function passingValidationLists(): string[] {
  return element<HTMLTextAreaElement>("passing-lists").value
    .split(/[,;\n]+/)
    .map((value) => value.trim())
    .filter(Boolean);
}

function renderValidationResults(issues: XLSFormValidationIssue[]): void {
  const card = element("validation-results-card");
  const container = element("validation-results");
  const errors = issues.filter((issue) => issue.severity === "error").length;
  container.replaceChildren();
  element("validation-summary").textContent = issues.length === 0
    ? t("validationClean")
    : t("validationSummary", { count: issues.length, errors });

  if (issues.length === 0) {
    const clean = document.createElement("div");
    clean.className = "validation-empty";
    clean.textContent = t("validationClean");
    container.appendChild(clean);
  } else {
    issues.forEach((issue) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "validation-issue";
      const title = document.createElement("span");
      title.className = "validation-issue-title";
      const badge = document.createElement("span");
      badge.className = `severity-badge severity-${issue.severity}`;
      badge.textContent = issue.severity === "error" ? t("severityError") : issue.severity;
      const location = document.createElement("span");
      location.textContent = `${issue.sheetName} · ${issue.name}`;
      const detail = document.createElement("span");
      detail.className = "validation-issue-detail";
      detail.textContent = issue.detail;
      title.append(badge, location);
      button.append(title, detail);
      button.addEventListener("click", async () => {
        try {
          await selectValidationIssue(issue);
        } catch (error) {
          showError(error);
        }
      });
      container.appendChild(button);
    });
  }
  card.classList.remove("hidden");
}

async function handleReferenceComparison(): Promise<void> {
  setBusy(true);
  clearResult();
  try {
    const file = element<HTMLInputElement>("reference-file").files?.[0];
    if (!file) throw new Error(t("selectReferenceFile"));
    showProgress(t("readingReference"), 0, 2);
    const [reference, current] = await Promise.all([
      readReferenceXLSForm(file),
      readCurrentXLSForm()
    ]);
    showProgress(t("comparingForms"), 1, 2);
    currentValidationIssues = validateXLSFormAgainstReference(reference, current, {
      checks: selectedValidationChecks(),
      passingLists: passingValidationLists(),
      language: interfaceLanguage
    });
    renderValidationResults(currentValidationIssues);
    element<HTMLButtonElement>("export-validation-report").disabled = false;
    hideProgress();
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
  }
}

async function exportValidationReport(): Promise<void> {
  if (!currentValidationIssues) return;
  setBusy(true);
  try {
    showProgress(t("writingExcel"), 0, 1);
    await writeValidationReport(currentValidationIssues);
    showResult(`<strong>${escapeHtml(t("reportSaved"))}</strong>`);
    window.setTimeout(hideProgress, 800);
  } catch (error) {
    showError(error);
  } finally {
    setBusy(false);
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "'": "&#39;",
    '"': "&quot;"
  })[character] || character);
}

function clearPreview(): void {
  step(1);
  input("issues-only").checked = false;
  element("preview-list").classList.remove("filtered");
  element("workflow").classList.remove("hidden");
  currentPlan = null;
  blockedRows.clear();
  warningRows.clear();
  element("preview-card").classList.add("hidden");
  element("preview-list").replaceChildren();
}

Office.onReady((info) => {
  populateLanguages();
  applyInterfaceLanguage(interfaceLanguage);

  element<HTMLButtonElement>("settings-button").addEventListener("click", () => toggleSettings());
  element<HTMLButtonElement>("close-settings").addEventListener("click", () => toggleSettings(false));
  element<HTMLSelectElement>("interface-language").addEventListener("change", (event) => {
    const language = (event.target as HTMLSelectElement).value;
    if (language === "pt" || language === "en") applyInterfaceLanguage(language);
  });

  step(1);
  void loadServerCatalog();
  element("workflow").addEventListener("change", refreshWorkflow);
  element("terms").addEventListener("input", () => dictionaries.set(direction, input("terms").value));
  element("provider").addEventListener("change", () => {
    input("rate").value = "";
    input("out-rate").value = "";
  });
  element("forget").addEventListener("click", () => {
    memory.clear();
    element("memory-status").textContent = t("forgot");
  });
  const key = input("direct-key");
  const password = input("key-password");
  const result = element("key-result");
  const syncStorage = () => {
    let saved = false;
    try { saved = hasSavedKey(selectedPersonalProvider()); } catch { /* Manual entry still works. */ }
    element("key-save").hidden = saved;
    element("key-unlock").hidden = element("key-delete").hidden = !saved;
    return saved;
  };
  element<HTMLDetailsElement>("key-storage").open = syncStorage();
  document.querySelectorAll<HTMLInputElement>('input[name="service-mode"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      chosenMode = serviceMode();
      refreshServicePanels();
    });
  });
  element("personal-provider").addEventListener("change", () => {
    refreshPersonalProvider();
    element<HTMLDetailsElement>("key-storage").open = syncStorage();
    input("rate").value = "";
    input("out-rate").value = "";
  });
  key.addEventListener("input", () => {
    result.textContent = "";
    personalKeys.set(selectedPersonalProvider(), key.value);
  });
  const requirePersonalKey = (): boolean => {
    const provider = selectedPersonalProvider();
    if (!key.value.trim()) {
      result.textContent = t("missingKey");
      key.focus();
      return false;
    }
    if (provider === "microsoft" && !input("direct-region").value.trim()) {
      result.textContent = t("missingRegion");
      input("direct-region").focus();
      return false;
    }
    return true;
  };
  for (const action of ["save", "unlock", "delete", "test"]) {
    element("key-" + action).addEventListener("click", async () => {
      if (busy) return;
      const provider = selectedPersonalProvider();
      const apiKey = key.value.trim();
      if ((action === "test" && !requirePersonalKey()) || (action === "save" && !apiKey)) {
        if (action === "save") { result.textContent = t("missingKey"); key.focus(); }
        return;
      }
      setBusy(true);
      result.textContent = "";
      try {
        if (action === "save") {
          await saveKey(apiKey, password.value, provider);
          result.textContent = t("savedLocal");
        } else if (action === "unlock") {
          key.value = await unlockKey(password.value, provider);
          personalKeys.set(provider, key.value);
          result.textContent = t("unlocked");
        } else if (action === "delete") {
          deleteSavedKey(provider);
          key.value = "";
          personalKeys.delete(provider);
          result.textContent = t("removed");
        } else {
          result.textContent = t("testingKey");
          const response = await translateBatch({
            provider, personalOnly: true, userCredentials: personalCredentials(provider),
            sourceLanguage: "English", sourceCode: "en", targetLanguage: "Portuguese", targetCode: "pt",
            localeStyle: "Neutral", glossary: {}, items: [{ id: "test", text: "Water" }]
          });
          const item = response.translations[0];
          const ok = item?.id === "test" && typeof item.text === "string" && item.text.trim();
          result.textContent = t(ok ? "testOK" : "testFail", { provider: providerLabel(provider) });
        }
      } catch (error) {
        result.textContent = error instanceof TranslationFailure ? error.message :
          t(action === "save" ? "storageFail" : action + "Fail", { provider: providerLabel(provider) });
      } finally {
        if (action !== "test") password.value = "";
        syncStorage();
        setBusy(false);
        result.scrollIntoView({ block: "nearest" });
      }
    });
  }
  const previewService = (mode: ServiceMode) => runStage(async () => {
    if (mode === "free") toggleSettings(false);
    if (!analysed) return;
    // Recalculate the free quota after glossary and memory hits, before any network request.
    if (mode === "free" && stage === 3) {
      // Never leave a paid request ready to send if the free estimate fails.
      quote = null;
      step(2);
    }
    quote = await makeQuote(analysed, mode);
    element("memory-status").textContent = "";
    step(3);
  });
  element("prepare").addEventListener("click", () => {
    const mode = serviceMode();
    if (mode === "personal") {
      if (!requirePersonalKey()) return;
      password.value = "";
    }
    void previewService(mode);
  });
  element("free-retry").addEventListener("click", () => {
    chosenMode = "free";
    void previewService("free");
  });
  element("resume-translation").addEventListener("click", () => {
    toggleSettings(false);
    element("send").scrollIntoView({ block: "center" });
    element("send").focus();
  });
  element("change-key").addEventListener("click", () => {
    if (quote?.personalOnly) {
      clearResult();
      step(2);
      setServiceMode("personal");
      key.focus();
      return;
    }
    toggleSettings(true);
    window.dispatchEvent(new CustomEvent("xlsform-api-key-required", { detail: { provider: quote?.provider } }));
    element("personal-api-section").scrollIntoView({ block: "start" });
  });
  window.addEventListener("xlsform-key-changed", event => {
    const provider = (event as CustomEvent).detail?.provider;
    if (stage === 3 && (!provider || provider === quote?.provider)) clearResult();
  });
  element("prices").addEventListener("toggle", updateCost);
  element("send").addEventListener("click", () => runStage(async () => {
    toggleSettings(false);
    window.dispatchEvent(new Event("xlsform-translation-start"));
    if (analysed && quote) await translatePlan(analysed, quote);
  }));
  element("back-config").addEventListener("click", () => { clearResult(); step(2); });
  element("back-scope").addEventListener("click", () => { clearResult(); step(1); });
  element("prices").addEventListener("input", updateCost);
  element("issues-only").addEventListener("change", () => {
    element("preview-list").classList.toggle("filtered", input("issues-only").checked);
  });
  for (const id of ["form-mode", "selection-mode"]) {
    element(id).addEventListener("click", () => {
      selectionMode = id === "selection-mode";
      refreshWorkflow();
    });
  }
  element("swap").addEventListener("click", () => {
    const source = element<HTMLSelectElement>("source-language");
    const target = element<HTMLSelectElement>("target-language");
    [source.value, target.value] = [target.value, source.value];
    refreshWorkflow();
  });
  element<HTMLButtonElement>("translate-selection").addEventListener("click", analyse);
  element<HTMLButtonElement>("translate-xlsform").addEventListener("click", analyse);
  element<HTMLButtonElement>("validate-xlsform").addEventListener("click", analyseXLSForm);
  element<HTMLButtonElement>("toggle-reference-validator").addEventListener("click", () => toggleReferenceValidator());
  element<HTMLButtonElement>("close-reference-validator").addEventListener("click", () => toggleReferenceValidator(false));
  element<HTMLButtonElement>("compare-reference").addEventListener("click", handleReferenceComparison);
  element<HTMLButtonElement>("export-validation-report").addEventListener("click", exportValidationReport);
  element<HTMLButtonElement>("close-validation-results").addEventListener("click", () => {
    element("validation-results-card").classList.add("hidden");
  });
  element<HTMLButtonElement>("toggle-template-builder").addEventListener("click", () => toggleTemplateBuilder());
  element<HTMLButtonElement>("close-template-builder").addEventListener("click", () => toggleTemplateBuilder(false));
  element<HTMLSelectElement>("template-primary-language").addEventListener("change", updateTemplatePrimaryLanguage);
  element<HTMLButtonElement>("create-template").addEventListener("click", handleCreateTemplate);
  element<HTMLButtonElement>("add-template-languages").addEventListener("click", handleAddTemplateLanguages);
  element<HTMLButtonElement>("apply-translations").addEventListener("click", async () => {
    setBusy(true);
    try {
      await applyCurrentPlan();
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  });
  element<HTMLButtonElement>("clear-preview").addEventListener("click", () => {
    element("discard-review").hidden = !element("discard-review").hidden;
  });
  element("confirm-discard").addEventListener("click", () => {
    clearResult();
    clearPreview();
  });
  element("keep-review").addEventListener("click", () => {
    element("discard-review").hidden = true;
  });

  if (info.host !== Office.HostType.Excel) {
    element("office-warning").classList.remove("hidden");
  }
});
