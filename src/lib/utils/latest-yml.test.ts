import { describe, it, expect } from 'vitest'
import { parseSha512 } from './latest-yml'

/** Conteúdo real do latest.yml publicado na release v0.4.2. */
const REAL = `version: 0.4.2
files:
  - url: NexSales-Instalador.exe
    sha512: D9R20xeWb3Eksowy0xhVrrtpCvDu5UsjUCJCnSnF1bObQPKJDwwXtDVqJ+AtBLS3MAra3ICLveSrKzdskhifAw==
    size: 164558454
path: NexSales-Instalador.exe
sha512: D9R20xeWb3Eksowy0xhVrrtpCvDu5UsjUCJCnSnF1bObQPKJDwwXtDVqJ+AtBLS3MAra3ICLveSrKzdskhifAw==
releaseDate: '2026-11-30T16:57:52.366Z'
`

describe('parseSha512', () => {
  it('lê o hash do arquivo publicado de verdade', () => {
    expect(parseSha512(REAL)).toBe(
      'D9R20xeWb3Eksowy0xhVrrtpCvDu5UsjUCJCnSnF1bObQPKJDwwXtDVqJ+AtBLS3MAra3ICLveSrKzdskhifAw==',
    )
  })

  it('pega o da raiz, não o indentado dentro de files', () => {
    // Num release com mais de um arquivo, o primeiro item da lista pode não
    // ser o instalador. O valor da raiz é o que corresponde ao `path:`.
    const doisArquivos = `version: 1.0.0
files:
  - url: outro-arquivo.exe
    sha512: HASH-DO-PRIMEIRO-DA-LISTA==
    size: 100
  - url: NexSales-Instalador.exe
    sha512: HASH-DO-INSTALADOR==
    size: 200
path: NexSales-Instalador.exe
sha512: HASH-DO-INSTALADOR==
releaseDate: '2026-11-30T16:57:52.366Z'
`
    expect(parseSha512(doisArquivos)).toBe('HASH-DO-INSTALADOR==')
  })

  it('aceita o arquivo com quebra de linha do Windows', () => {
    // O build roda no Windows; o arquivo pode vir com CRLF. Sem tratar isso,
    // o \r entraria no hash e a comparação do usuário nunca bateria.
    const crlf = REAL.replace(/\n/g, '\r\n')
    expect(parseSha512(crlf)).toBe(
      'D9R20xeWb3Eksowy0xhVrrtpCvDu5UsjUCJCnSnF1bObQPKJDwwXtDVqJ+AtBLS3MAra3ICLveSrKzdskhifAw==',
    )
  })

  it('devolve null quando o campo não existe, em vez de quebrar', () => {
    expect(parseSha512('version: 1.0.0\npath: app.exe\n')).toBeNull()
    expect(parseSha512('')).toBeNull()
  })
})
