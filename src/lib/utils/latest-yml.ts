/**
 * Leitura do `latest.yml` — o arquivo que o electron-builder publica em toda
 * release e que o atualizador automático usa para conferir o download.
 *
 * Fica separado do resto porque é a única parte do caminho que depende do
 * FORMATO DE OUTRO PROGRAMA. Se o electron-builder mudar o layout do
 * arquivo, é aqui que quebra — e o teste ao lado avisa.
 */

/**
 * Extrai o SHA-512 (base64) do instalador.
 *
 * A palavra `sha512:` aparece DUAS vezes no arquivo, com o mesmo valor: uma
 * indentada, dentro da lista `files:`, e outra na raiz. A âncora de início
 * de linha sem espaço escolhe a da raiz de propósito — a indentada pertence
 * a um item de lista e, num release com mais de um arquivo, seria o hash do
 * primeiro da lista, não necessariamente o do instalador.
 *
 * Devolve null quando não encontra, em vez de lançar: não achar a impressão
 * digital esconde essa informação da tela, não derruba o download.
 */
export function parseSha512(yml: string): string | null {
  const m = yml.match(/^sha512:[ \t]*(\S+)[ \t]*$/m)
  return m ? m[1] : null
}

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
