import { describe, it, expect } from 'vitest'
import { parseSha512PorArquivo } from './latest-yml'

/** Formato do latest-mac.yml, que lista um arquivo por tipo de Mac. */
const MAC = `version: 0.6.0
files:
  - url: NexSales-Mac-arm64.dmg
    sha512: HASH-ARM==
    size: 90000000
  - url: NexSales-Mac-x64.dmg
    sha512: HASH-INTEL==
    size: 95000000
path: NexSales-Mac-arm64.dmg
sha512: HASH-ARM==
releaseDate: '2026-11-30T20:00:00.000Z'
`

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

describe('parseSha512PorArquivo', () => {
  it('da a cada tipo de Mac o seu proprio hash', () => {
    expect(parseSha512PorArquivo(MAC)).toEqual({
      'NexSales-Mac-arm64.dmg': 'HASH-ARM==',
      'NexSales-Mac-x64.dmg': 'HASH-INTEL==',
    })
  })

  it('nao confunde o hash da raiz com o de um arquivo', () => {
    // O da raiz repete o do primeiro item. Se ele entrasse no mapa com a
    // chave errada, o Intel receberia o hash do Apple Silicon e a
    // conferencia do usuario falharia num arquivo intacto.
    const mapa = parseSha512PorArquivo(MAC)
    expect(Object.keys(mapa)).toHaveLength(2)
    expect(mapa['NexSales-Mac-x64.dmg']).toBe('HASH-INTEL==')
  })

  it('funciona com um arquivo so, como no latest.yml do Windows', () => {
    expect(parseSha512PorArquivo(REAL)).toEqual({
      'NexSales-Instalador.exe':
        'D9R20xeWb3Eksowy0xhVrrtpCvDu5UsjUCJCnSnF1bObQPKJDwwXtDVqJ+AtBLS3MAra3ICLveSrKzdskhifAw==',
    })
  })

  it('aceita quebra de linha do Windows e devolve vazio sem lista', () => {
    expect(parseSha512PorArquivo(MAC.replace(/\n/g, '\r\n'))['NexSales-Mac-x64.dmg'])
      .toBe('HASH-INTEL==')
    expect(parseSha512PorArquivo('version: 1.0.0\n')).toEqual({})
  })
})
