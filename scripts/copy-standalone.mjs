import { cp } from 'node:fs/promises'

await cp('.next/static', '.next/standalone/.next/static', { recursive: true })
await cp('public', '.next/standalone/public', { recursive: true })

// O binario do better-sqlite3 tem que ser o do ABI do ELECTRON.
//
// Quem roda o server.js no app instalado e o node embutido no Electron
// (ELECTRON_RUN_AS_NODE, ver electron/main.cjs), e nao o node da maquina.
// O `next build` copia para o standalone o binario que estiver em
// node_modules/ na hora — que naquele momento ainda e o do node do sistema.
// Esta copia acontece DEPOIS do `electron-builder install-app-deps` e e o
// que garante que o standalone leve o binario certo.
//
// Se isto sair de ordem, o app instalado abre e morre ao tocar no banco,
// com `NODE_MODULE_VERSION` nao conferindo.
await cp(
  'node_modules/better-sqlite3/build/Release/better_sqlite3.node',
  '.next/standalone/node_modules/better-sqlite3/build/Release/better_sqlite3.node',
  { force: true },
)

console.log('standalone assets copied')
