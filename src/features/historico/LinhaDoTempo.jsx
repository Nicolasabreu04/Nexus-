import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router'
import { DepartamentoTag } from '../../components/documentos/DepartamentoTag.jsx'
import { IconeOperacao } from '../../components/historico/IconeOperacao.jsx'
import { ResultadoBadge } from '../../components/historico/ResultadoBadge.jsx'
import { Avatar } from '../../components/ui/Avatar.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Skeleton } from '../../components/ui/Skeleton.jsx'
import { OPERACOES, RESPONSAVEL_SISTEMA } from '../../models/eventos.js'
import { formatarNumero } from '../../utils/formatters.js'
import { format, parseISO } from 'date-fns'

/** Quantos eventos aparecem de início e a cada "carregar mais". */
const LOTE = 40

function Evento({ evento, ultimo }) {
  return (
    <li className="relative grid grid-cols-[3rem_auto_minmax(0,1fr)] gap-x-3 px-5 py-3 transition-colors hover:bg-surface-muted/40">
      <time dateTime={evento.ocorridoEm} className="pt-1.5 text-right text-xs tabular-nums text-fg-muted">
        {format(parseISO(evento.ocorridoEm), 'HH:mm')}
      </time>

      <div className="relative flex justify-center">
        <IconeOperacao operacao={evento.operacao} resultado={evento.resultado} />
        {!ultimo && <span className="absolute top-9 -bottom-3 w-px bg-line" aria-hidden="true" />}
      </div>

      <div className="flex min-w-0 flex-col gap-2 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div className="min-w-0 pt-0.5">
          <p className="text-[13px] font-semibold text-fg">{OPERACOES[evento.operacao]?.rotulo ?? evento.operacao}</p>
          <Link
            to={`/documentos?doc=${evento.documentoId}`}
            className="mt-0.5 block truncate font-mono text-[12.5px] text-primary hover:underline"
            title="Abrir o documento"
          >
            {evento.nomeDocumento}
          </Link>
          <p className="mt-0.5 text-xs text-fg-muted">{evento.detalhe}</p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 lg:justify-end lg:pt-0.5">
          <DepartamentoTag sigla={evento.departamento} />
          <span className="flex items-center gap-1.5 text-xs text-fg-muted">
            {evento.responsavel === RESPONSAVEL_SISTEMA ? (
              <span className="grid size-6 place-items-center rounded-full bg-brand text-[9px] font-bold text-brand-fg" aria-hidden="true">
                NF
              </span>
            ) : (
              <Avatar nome={evento.responsavel} size="sm" className="size-6 text-[10px]" />
            )}
            {evento.responsavel}
          </span>
          <ResultadoBadge resultado={evento.resultado} />
        </div>
      </div>
    </li>
  )
}

/** Linha do tempo agrupada por dia, com "carregar mais". */
export function LinhaDoTempo({ grupos, total }) {
  const [limite, setLimite] = useState(LOTE)

  let restantes = limite
  const visiveis = []
  for (const grupo of grupos) {
    if (restantes <= 0) break
    const eventos = grupo.eventos.slice(0, restantes)
    visiveis.push({ ...grupo, eventos, parcial: eventos.length < grupo.eventos.length })
    restantes -= eventos.length
  }
  const exibidos = Math.min(limite, total)

  return (
    <div>
      {visiveis.map((grupo) => (
        <section key={grupo.chave} aria-labelledby={`dia-${grupo.chave}`}>
          <h3
            id={`dia-${grupo.chave}`}
            className="sticky top-14 z-10 flex items-center justify-between border-y border-line bg-surface-muted/95 px-5 py-2 text-xs font-semibold text-fg-muted backdrop-blur first:border-t-0"
          >
            {grupo.rotulo}
            <span className="font-normal">
              {grupo.eventos.length} {grupo.eventos.length === 1 ? 'operação' : 'operações'}
              {grupo.parcial && '+'}
            </span>
          </h3>
          <ol>
            {grupo.eventos.map((evento, indice) => (
              <Evento key={evento.id} evento={evento} ultimo={indice === grupo.eventos.length - 1} />
            ))}
          </ol>
        </section>
      ))}

      <div className="flex flex-col items-center gap-2 border-t border-line px-5 py-4 text-[13px] text-fg-muted">
        <p aria-live="polite">
          Exibindo {formatarNumero(exibidos)} de {formatarNumero(total)} operações
        </p>
        {exibidos < total && (
          <Button variant="secondary" size="sm" onClick={() => setLimite((atual) => atual + LOTE)}>
            <ChevronDown />
            Carregar mais
          </Button>
        )}
      </div>
    </div>
  )
}

export function LinhaDoTempoSkeleton() {
  return (
    <div className="divide-y divide-line" aria-busy="true" aria-label="Carregando histórico">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="hidden h-5 w-20 rounded-full sm:block" />
        </div>
      ))}
    </div>
  )
}
