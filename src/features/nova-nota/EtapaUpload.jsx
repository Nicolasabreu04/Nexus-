import { ArrowRight, FolderInput, ScanText } from 'lucide-react'
import { Link } from 'react-router'
import { FilePreview } from '../../components/forms/FilePreview.jsx'
import { UploadDropzone } from '../../components/forms/UploadDropzone.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card.jsx'

/** Etapa 1 — recebimento do documento fiscal. */
export function EtapaUpload({ arquivo, lendo, onSelecionar, onRemover, onContinuar }) {
  return (
    <Card className="mx-auto max-w-3xl animate-fade-in">
      <CardHeader>
        <div>
          <CardTitle>Recebimento do documento</CardTitle>
          <CardDescription>Envie a nota fiscal recebida do portal do fornecedor ou por e-mail.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {arquivo ? (
          <>
            <FilePreview arquivo={arquivo} onRemover={lendo ? undefined : onRemover} />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-fg-muted">
                <ScanText className="size-3.5 shrink-0" aria-hidden="true" />
                Ao continuar, o sistema lê o documento e preenche os dados automaticamente.
              </p>
              <Button onClick={onContinuar} loading={lendo}>
                {lendo ? 'Lendo documento…' : 'Continuar'}
                {!lendo && <ArrowRight />}
              </Button>
            </div>
          </>
        ) : (
          <>
            <UploadDropzone onSelecionar={onSelecionar} />
            <p className="flex flex-wrap items-center justify-center gap-x-1.5 text-[13px] text-fg-muted">
              <FolderInput className="size-4 shrink-0" aria-hidden="true" />
              Tem várias notas?
              <Link to="/lote" className="font-medium text-primary hover:underline">
                Envie todas de uma vez em Notas em lote
              </Link>
            </p>
          </>
        )}

        <p className="rounded-md bg-surface-muted px-3.5 py-2.5 text-xs leading-relaxed text-fg-muted">
          <strong className="font-medium text-fg">Prefira o XML da nota:</strong> os dados são lidos com exatidão. No PDF,
          a leitura é aproximada e exige conferência atenta. O arquivo não é enviado a um servidor — a leitura acontece no
          próprio navegador, e a movimentação para a pasta de destino será feita pelo módulo de backend.
        </p>
      </CardContent>
    </Card>
  )
}
