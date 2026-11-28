import { FileCode2, FileText, Loader2, Pencil, Trash2 } from 'lucide-react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { cn } from '../../utils/cn.js'
import { formatarTamanho } from '../../utils/formatters.js'

const SITUACOES = {
  lendo: { rotulo: 'Lendo…', tom: 'neutral' },
  pronta: { rotulo: 'Pronta', tom: 'success' },
  incompleta: { rotulo: 'Faltam dados', tom: 'warning' },
  duplicada: { rotulo: 'Repetida', tom: 'danger' },
  registrada: { rotulo: 'Registrada', tom: 'success' },
  falhou: { rotulo: 'Não registrada', tom: 'danger' },
}

function Detalhe({ situacao }) {
  const { situacao: tipo, erros, duplicidade, documento, erroRegistro } = situacao
  if (tipo === 'registrada') return <span className="text-fg-muted">Guardada em {documento.pastaDestino}</span>
  if (tipo === 'falhou') return <span className="text-danger-fg">{erroRegistro}</span>
  if (tipo === 'duplicada') return <span className="text-danger-fg">{duplicidade} Não será registrada.</span>
  if (tipo === 'incompleta') {
    return (
      <span className="text-warning-fg">
        {erros.length === 1 ? erros[0] : `${erros.length} campos a corrigir — ${erros[0]}`}
      </span>
    )
  }
  return null
}

/** Notas do lote: uma linha por arquivo, com o nome que ele terá e o que falta resolver. */
export function ListaLote({ situacoes, bloqueado, onConferir, onRemover }) {
  return (
    <ul className="divide-y divide-line">
      {situacoes.map((s) => {
        const { item } = s
        const Icone = item.extensao === 'xml' ? FileCode2 : FileText
        const config = SITUACOES[s.situacao]
        const nome = s.documento?.nomeFinal ?? s.nomePrevisto
        const editavel = !bloqueado && ['pronta', 'incompleta', 'duplicada'].includes(s.situacao)

        return (
          <li key={item.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 px-4 py-3 sm:flex-nowrap sm:px-5">
            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md border border-line bg-surface-muted text-fg-muted">
              {s.situacao === 'lendo' ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Icone className="size-4" aria-hidden="true" />
              )}
            </span>

            <div className="min-w-0 flex-1 text-[13px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate font-medium text-fg" title={item.arquivo.name}>
                  {item.arquivo.name}
                </span>
                <span className="text-xs text-fg-subtle">{formatarTamanho(item.arquivo.size)}</span>
                <Badge tone={config.tom} dot>
                  {config.rotulo}
                </Badge>
              </div>
              {nome && (
                <p
                  className={cn(
                    'mt-1 break-all font-mono text-xs',
                    s.situacao === 'registrada' || s.situacao === 'pronta' ? 'text-primary' : 'text-fg-muted',
                  )}
                >
                  → {nome}
                </p>
              )}
              <p className="mt-0.5 text-xs">
                <Detalhe situacao={s} />
              </p>
            </div>

            {editavel && (
              <div className="ml-auto flex shrink-0 gap-1">
                <Button variant="secondary" size="sm" onClick={() => onConferir(s)}>
                  <Pencil />
                  Conferir
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemover(item.id)}
                  aria-label={`Remover ${item.arquivo.name} do lote`}
                >
                  <Trash2 />
                </Button>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
