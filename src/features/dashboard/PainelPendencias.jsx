import { CalendarClock, ClipboardCheck, FileWarning, PartyPopper } from 'lucide-react'
import { Link } from 'react-router'
import { Badge } from '../../components/ui/Badge.jsx'
import { Card, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card.jsx'
import { cn } from '../../utils/cn.js'
import { descreverVencimento, formatarTempoRelativo } from '../../utils/formatters.js'

const SECOES = [
  {
    chave: 'aguardandoConferencia',
    titulo: 'Aguardando conferência',
    icon: ClipboardCheck,
    tom: 'bg-primary-soft text-primary',
    link: '/documentos?status=pendente,em_conferencia',
    detalhe: (d) => `Recebida ${formatarTempoRelativo(d.recebidoEm)}`,
  },
  {
    chave: 'informacoesIncompletas',
    titulo: 'Informações incompletas',
    icon: FileWarning,
    tom: 'bg-danger-soft text-danger-fg',
    link: '/documentos?status=inconsistente',
    detalhe: (d) => d.observacao,
  },
  {
    chave: 'vencimentoProximo',
    titulo: 'Vencimento próximo',
    icon: CalendarClock,
    tom: 'bg-warning-soft text-warning-fg',
    link: '/documentos?vencimento=proximo',
    detalhe: (d) => descreverVencimento(d.vencimento),
  },
]

function SecaoPendencia({ secao, resumo }) {
  const Icon = secao.icon

  return (
    <section className="px-5 py-4">
      <div className="mb-2 flex items-center gap-2.5">
        <span className={cn('grid size-6 place-items-center rounded-md', secao.tom)}>
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
        <h3 className="flex-1 text-[13px] font-semibold text-fg">{secao.titulo}</h3>
        <span className="text-[13px] font-semibold tabular-nums text-fg">{resumo.total}</span>
      </div>

      {resumo.total === 0 ? (
        <p className="pl-8.5 text-xs text-fg-muted">Nenhuma nota nesta situação.</p>
      ) : (
        <>
          <ul className="space-y-1.5 pl-8.5">
            {resumo.itens.map((documento) => (
              <li key={documento.id} className="min-w-0 text-xs">
                <p className="truncate text-fg">
                  <span className="font-mono">NF {documento.numeroNf}</span>
                  <span className="text-fg-muted"> · {documento.fornecedor} · {documento.filial}</span>
                </p>
                <p className="truncate text-fg-muted">{secao.detalhe(documento)}</p>
              </li>
            ))}
          </ul>
          {resumo.total > resumo.itens.length && (
            <Link to={secao.link} className="mt-2 inline-block pl-8.5 text-xs font-medium text-primary hover:underline">
              Ver todas ({resumo.total})
            </Link>
          )}
        </>
      )}
    </section>
  )
}

/** Painel de atenção: o que precisa de ação do usuário. */
export function PainelPendencias({ pendencias }) {
  const totalGeral = SECOES.reduce((soma, secao) => soma + pendencias[secao.chave].total, 0)

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div>
          <CardTitle>Pendências</CardTitle>
          <CardDescription>Notas que precisam da sua atenção</CardDescription>
        </div>
        {totalGeral > 0 && (
          <Badge tone="warning" dot>
            {totalGeral} {totalGeral === 1 ? 'item' : 'itens'}
          </Badge>
        )}
      </CardHeader>

      {totalGeral === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-5 py-10 text-center">
          <PartyPopper className="mb-2 size-5 text-success" aria-hidden="true" />
          <p className="text-[13px] font-medium text-fg">Tudo em dia</p>
          <p className="text-xs text-fg-muted">Nenhuma pendência no momento.</p>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {SECOES.map((secao) => (
            <SecaoPendencia key={secao.chave} secao={secao} resumo={pendencias[secao.chave]} />
          ))}
        </div>
      )}
    </Card>
  )
}
