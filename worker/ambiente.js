// O config e a agenda foram escritos para o navegador (window.SALAO, window.SEDA_AGENDA).
// No Worker não existe "window": este módulo vem primeiro e faz window apontar para o global.
globalThis.window = globalThis;
