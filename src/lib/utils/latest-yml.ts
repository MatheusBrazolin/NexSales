/**
 * Leitura do `latest.yml` — o arquivo que o electron-builder publica em toda
 * release e que o atualizador automático usa para conferir o download.
 *
 * Fica separado do resto porque é a única parte do caminho que depende do
 * FORMATO DE OUTRO PROGRAMA. Se o electron-builder mudar o layout do
 * arquivo, é aqui que quebra — e o teste ao lado avisa.
 */

/**
 * Mapa `nome do arquivo` -> SHA-512, lido da lista `files:`.
 *
 * O latest-mac.yml traz mais de um arquivo (um por tipo de Mac), entao o
 * hash da raiz nao serve: ele corresponde a um so. Aqui cada arquivo fica
 * com o seu.
 *
 * O `sha512:` da raiz NAO entra: a expressao exige espaco antes, e so os
 * de dentro da lista sao indentados.
 */
export function parseSha512PorArquivo(yml: string): Record<string, string> {
  const saida: Record<string, string> = {}
  let arquivoAtual: string | null = null

  for (const linha of yml.split(/\r?\n/)) {
    const url = linha.match(/^[ \t]*-[ \t]+url:[ \t]*(\S+)[ \t]*$/)
    if (url) {
      arquivoAtual = url[1]
      continue
    }
    const sha = linha.match(/^[ \t]+sha512:[ \t]*(\S+)[ \t]*$/)
    if (sha && arquivoAtual) {
      saida[arquivoAtual] = sha[1]
      arquivoAtual = null
    }
  }

  return saida
}
