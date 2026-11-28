import { useState } from 'react'
import { Download, FilePlus2, FolderDown, Info } from 'lucide-react'
import { UploadDropzone } from '../components/forms/UploadDropzone.jsx'
import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card.jsx'
import { Modal } from '../components/ui/Modal.jsx'
import { ConferenciaNotaLote } from '../features/lote/ConferenciaNotaLote.jsx'
import { ListaLote } from '../features/lote/ListaLote.jsx'
import { MAXIMO_POR_LOTE, useLote } from '../features/lote/useLote.js'
import { usePageMeta } from '../hooks/usePageMeta.js'

function Resumo({ contagem }) {
  const partes = [
    contagem.pronta && `${contagem.pronta} pronta(s)`,
    contagem.incompleta && `${contagem.incompleta} com dados a completar`,
    contagem.duplicada && `${contagem.duplicada} repetida(s)`,
    contagem.lendo && `${contagem.lendo} em leitura`,
    contagem.registrada && `${contagem.registrada} registrada(s)`,
    contagem.falhou && `${contagem.falhou} não registrada(s)`,
  ].filter(Boolean)
  return <p className="text-[13px] text-fg-muted">{partes.join(' · ')}</p>
}

export default function Lote() {
  const { titulo, descricao } = usePageMeta()
  const lote = useLote()
  const [emConferencia, setEmConferencia] = useState(null)
  const { bloqueioNavegacao } = lote
  const temItens = lote.itens.length > 0

  return (
    <>
      <PageHeader title={titulo} description={descricao} />

      <div className="mx-auto max-w-5xl space-y-5">
        {!lote.finalizado && (
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{temItens ? 'Adicionar mais notas' : 'Selecione as notas'}</CardTitle>
                <CardDescription>
                  PDFs e XMLs, até {MAXIMO_POR_LOTE} por lote. Cada nota é lida automaticamente; você confere a lista e
                  baixa todas já renomeadas em um ZIP.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <UploadDropzone
                multiplo
                desabilitado={!lote.carregado || lote.registrando}
                onSelecionar={lote.adicionarArquivos}
              />
            </CardContent>
          </Card>
        )}

        {temItens && (
          <Card>
            <CardHeader className="flex-wrap gap-3">
              <div>
                <CardTitle>
                  {lote.finalizado ? 'Lote registrado' : `Notas do lote (${lote.itens.length})`}
                </CardTitle>
                <Resumo contagem={lote.contagem} />
              </div>
            </CardHeader>
            <ListaLote
              situacoes={lote.situacoes}
              bloqueado={lote.registrando}
              onConferir={setEmConferencia}
              onRemover={lote.removerItem}
            />

            <div className="space-y-3 border-t border-line px-4 py-4 sm:px-5">
              {lote.finalizado ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[13px] text-fg-muted">
                    Os arquivos renomeados estão no ZIP, organizados em DOCUMENTOS/ÁREA/FILIAL, com um índice para o Excel.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {lote.zip && (
                      <Button variant="secondary" onClick={lote.baixarZipNovamente}>
                        <Download />
                        Baixar ZIP novamente
                      </Button>
                    )}
                    <Button onClick={lote.novoLote}>
                      <FilePlus2 />
                      Novo lote
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {(lote.contagem.incompleta > 0 || lote.contagem.duplicada > 0) && (
                    <p className="flex items-start gap-1.5 text-xs text-fg-muted">
                      <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                      Só as notas prontas serão registradas. Use “Conferir” para completar as demais, ou remova-as do
                      lote.
                    </p>
                  )}
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface px-3.5 py-3 text-[13px] font-medium text-fg has-checked:border-primary/40 has-checked:bg-primary-soft/40">
                    <input
                      type="checkbox"
                      checked={lote.conferido}
                      onChange={(event) => lote.setConferido(event.target.checked)}
                      disabled={lote.lendo || !lote.prontas.length}
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                    />
                    Conferi os dados das notas prontas com os documentos originais.
                  </label>
                  <div className="flex justify-end">
                    <Button
                      onClick={lote.registrarProntas}
                      loading={lote.registrando}
                      disabled={!lote.conferido || lote.lendo || !lote.prontas.length}
                    >
                      <FolderDown />
                      {lote.registrando
                        ? 'Registrando…'
                        : `Registrar ${lote.prontas.length} nota(s) e baixar ZIP`}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </Card>
        )}
      </div>

      <ConferenciaNotaLote
        situacao={emConferencia}
        filiais={lote.filiais.dados}
        fornecedores={lote.fornecedores.dados}
        onFechar={() => setEmConferencia(null)}
        onSalvar={(id, valores) => {
          lote.salvarValores(id, valores)
          setEmConferencia(null)
        }}
      />

      <Modal
        open={bloqueioNavegacao.state === 'blocked'}
        onClose={() => bloqueioNavegacao.reset?.()}
        size="sm"
        title="Descartar o lote em andamento?"
        description="As notas selecionadas e as conferências feitas serão perdidas se você sair desta página."
        footer={
          <>
            <Button variant="secondary" onClick={() => bloqueioNavegacao.reset?.()}>
              Continuar no lote
            </Button>
            <Button variant="danger" onClick={() => bloqueioNavegacao.proceed?.()}>
              Descartar e sair
            </Button>
          </>
        }
      />
    </>
  )
}
