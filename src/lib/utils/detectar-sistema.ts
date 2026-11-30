/**
 * Que sistema está do outro lado da tela, e qual arquivo serve a ele.
 *
 * Fica separado do componente para poder ser testado com cada identificação
 * de navegador que importa, em vez de depender de abrir a tela num Mac,
 * num Windows e num iPad para conferir.
 */

export type Sistema = 'windows' | 'mac' | 'outro'

export type Plataforma = 'windows' | 'mac-arm64' | 'mac-x64'

/**
 * Detecta o sistema pela identificação do navegador.
 *
 * `maxTouchPoints` existe por causa do iPad: em "modo computador" ele se
 * identifica como Macintosh, e sem essa checagem receberia um .dmg que não
 * instala em iPad nenhum. Mac de verdade não reporta pontos de toque.
 */
export function detectarSistema(ua: string, pontosDeToque = 0): Sistema {
  if (/windows|win32|win64/i.test(ua)) return 'windows'
  if (/macintosh|mac os x/i.test(ua)) {
    return pontosDeToque > 1 ? 'outro' : 'mac'
  }
  return 'outro'
}

/**
 * Qual arquivo oferecer, dado o sistema e o que a release publicou.
 *
 * No Mac a preferência é Apple Silicon: o navegador não revela de forma
 * confiável se a máquina é Intel ou Apple, e desde 2020 todo Mac novo é
 * Apple. O arquivo do Intel continua à vista como alternativa.
 *
 * Num sistema não reconhecido devolve o do Windows, que é onde o PDV roda
 * — mas a tela avisa que não reconheceu e deixa a escolha à mostra.
 */
export function escolherArquivo<T extends { plataforma: Plataforma }>(
  sistema: Sistema,
  arquivos: T[],
): T | null {
  const buscar = (p: Plataforma) => arquivos.find((a) => a.plataforma === p) ?? null

  if (sistema === 'windows') return buscar('windows')
  if (sistema === 'mac') return buscar('mac-arm64') ?? buscar('mac-x64')
  return buscar('windows') ?? arquivos[0] ?? null
}
