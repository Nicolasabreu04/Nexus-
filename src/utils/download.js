/** Faz o navegador baixar um Blob como arquivo. */
export function baixarBlob(nomeArquivo, blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Baixa um objeto como arquivo .json no computador do usuário. */
export function baixarJson(nomeArquivo, dados) {
  baixarBlob(nomeArquivo, new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' }))
}
