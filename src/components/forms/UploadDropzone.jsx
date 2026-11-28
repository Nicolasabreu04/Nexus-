import { FileUp } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import { toast } from 'sonner'
import { TAMANHO_MAXIMO_BYTES, TIPOS_ACEITOS } from '../../models/arquivos.js'
import { cn } from '../../utils/cn.js'
import { formatarTamanho } from '../../utils/formatters.js'
import { Button } from '../ui/Button.jsx'

const MENSAGENS_ERRO = {
  'file-invalid-type': 'Formato não suportado. Envie um arquivo PDF ou XML.',
  'file-too-large': `O arquivo excede o limite de ${formatarTamanho(TAMANHO_MAXIMO_BYTES)}.`,
  'too-many-files': 'Envie apenas um documento por vez.',
}

/**
 * Área de recebimento de documento: arrastar e soltar ou selecionar no computador.
 * Aceita PDF ou XML de até 10 MB. Com `multiplo`, aceita vários de uma vez
 * (no seletor do Windows: Ctrl ou Shift + clique, ou Ctrl + A).
 *
 * @param {(arquivo: File) => void | (arquivos: File[]) => void} onSelecionar
 *        Recebe um arquivo; com `multiplo`, a lista de arquivos aceitos.
 */
export function UploadDropzone({ onSelecionar, multiplo = false, desabilitado = false }) {
  const { getRootProps, getInputProps, isDragActive, isDragReject, open } = useDropzone({
    accept: TIPOS_ACEITOS,
    maxSize: TAMANHO_MAXIMO_BYTES,
    multiple: multiplo,
    disabled: desabilitado,
    noClick: true,
    onDropAccepted: (arquivos) => onSelecionar(multiplo ? arquivos : arquivos[0]),
    onDropRejected: (rejeitados) => {
      const codigo = rejeitados[0]?.errors[0]?.code
      const nomes = multiplo ? rejeitados.map((r) => r.file.name).join(', ') : null
      toast.error(multiplo ? `${rejeitados.length} arquivo(s) não aceito(s)` : 'Documento não aceito', {
        description: [nomes, MENSAGENS_ERRO[codigo] ?? 'Verifique o arquivo e tente novamente.'].filter(Boolean).join(' — '),
      })
    },
  })

  return (
    <div
      {...getRootProps({
        className: cn(
          'flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-14 text-center transition-colors duration-150',
          !isDragActive && 'border-line-strong bg-surface hover:border-primary/40',
          isDragActive && !isDragReject && 'border-primary bg-primary-soft',
          isDragReject && 'border-danger bg-danger-soft',
        ),
      })}
    >
      <input {...getInputProps({ 'aria-label': multiplo ? 'Selecionar documentos fiscais' : 'Selecionar documento fiscal' })} />

      <span
        className={cn(
          'mb-4 grid size-14 place-items-center rounded-xl border transition-transform duration-150',
          isDragActive ? 'scale-105 border-primary/30 bg-surface text-primary' : 'border-line bg-surface-muted text-fg-muted',
        )}
      >
        <FileUp className="size-6" aria-hidden="true" />
      </span>

      <p className="text-base font-semibold text-fg">
        {isDragReject
          ? 'Formato não suportado'
          : isDragActive
            ? multiplo
              ? 'Solte os documentos para enviar'
              : 'Solte o documento para enviar'
            : multiplo
              ? 'Arraste as notas até aqui'
              : 'Arraste seu documento até aqui'}
      </p>
      <p className="mt-1 text-[13px] text-fg-muted">
        {multiplo
          ? 'Ou selecione no computador — segure Ctrl para escolher vários arquivos'
          : 'Ou selecione um arquivo no computador'}
      </p>

      <Button variant="secondary" onClick={open} className="mt-5" disabled={desabilitado}>
        {multiplo ? 'Selecionar arquivos' : 'Selecionar arquivo'}
      </Button>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs text-fg-muted">
        <span>Formatos aceitos:</span>
        <span className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono font-medium text-fg">PDF</span>
        <span className="rounded border border-line bg-surface px-1.5 py-0.5 font-mono font-medium text-fg">XML</span>
        <span aria-hidden="true">·</span>
        <span>Tamanho máximo: {formatarTamanho(TAMANHO_MAXIMO_BYTES)}</span>
      </div>
    </div>
  )
}
