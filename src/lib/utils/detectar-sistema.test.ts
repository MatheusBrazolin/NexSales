import { describe, it, expect } from 'vitest'
import { detectarSistema, escolherArquivo, type Plataforma } from './detectar-sistema'

/** Identificações reais, copiadas de navegadores de verdade. */
const UA = {
  windowsChrome:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  windowsEdge:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  macSafari:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  macChrome:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  ipadDesktop:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  linux:
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  android:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
}

describe('detectarSistema', () => {
  it('reconhece Windows', () => {
    expect(detectarSistema(UA.windowsChrome)).toBe('windows')
    expect(detectarSistema(UA.windowsEdge)).toBe('windows')
  })

  it('reconhece Mac', () => {
    expect(detectarSistema(UA.macSafari)).toBe('mac')
    expect(detectarSistema(UA.macChrome)).toBe('mac')
  })

  it('nao trata iPad como Mac', () => {
    // Um iPad em "modo computador" manda a MESMA identificação de um Mac.
    // Sem os pontos de toque ele receberia um .dmg, que nao instala em
    // iPad nenhum. Note que o UA abaixo e identico ao do macSafari.
    expect(UA.ipadDesktop).toBe(UA.macSafari)
    expect(detectarSistema(UA.ipadDesktop, 5)).toBe('outro')
    expect(detectarSistema(UA.macSafari, 0)).toBe('mac')
  })

  it('trata iPhone, Linux e Android como outro', () => {
    expect(detectarSistema(UA.iphone, 5)).toBe('outro')
    expect(detectarSistema(UA.linux)).toBe('outro')
    expect(detectarSistema(UA.android, 5)).toBe('outro')
  })

  it('nao quebra com identificacao vazia', () => {
    expect(detectarSistema('')).toBe('outro')
  })
})

describe('escolherArquivo', () => {
  const arquivo = (plataforma: Plataforma) => ({ plataforma, nome: plataforma })
  const todos = [arquivo('windows'), arquivo('mac-arm64'), arquivo('mac-x64')]

  it('da o .exe para quem esta no Windows', () => {
    expect(escolherArquivo('windows', todos)?.plataforma).toBe('windows')
  })

  it('da o Apple Silicon para quem esta no Mac', () => {
    expect(escolherArquivo('mac', todos)?.plataforma).toBe('mac-arm64')
  })

  it('cai no Mac Intel quando so ele existe', () => {
    const semArm = [arquivo('windows'), arquivo('mac-x64')]
    expect(escolherArquivo('mac', semArm)?.plataforma).toBe('mac-x64')
  })

  it('devolve nulo quando o sistema nao tem arquivo publicado', () => {
    // Uma release so de Windows aberta num Mac: melhor nao oferecer nada
    // para aquele sistema do que entregar um arquivo que nao roda.
    expect(escolherArquivo('mac', [arquivo('windows')])).toBeNull()
  })

  it('sugere o Windows em sistema nao reconhecido', () => {
    expect(escolherArquivo('outro', todos)?.plataforma).toBe('windows')
  })

  it('devolve nulo quando a release nao tem arquivo nenhum', () => {
    expect(escolherArquivo('windows', [])).toBeNull()
    expect(escolherArquivo('mac', [])).toBeNull()
    expect(escolherArquivo('outro', [])).toBeNull()
  })
})
