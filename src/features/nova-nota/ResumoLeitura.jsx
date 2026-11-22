import { CircleAlert, History, KeyRound, ScanText, TriangleAlert } from 'lucide-react'
import { formatarChaveAcesso } from '../../utils/leitura/chaveAcesso.js'
import { formatarData } from '../../utils/formatters.js'
import { cn } from '../../utils/cn.js'

const plural = (n, singular, pluralTexto) => `${n} ${n === 1 ? singular : pluralTexto}`

/** Painel no topo da etapa de dados: o que foi lido, o que foi sugerido e o que precisa de atenção. */
export function ResumoLeitura({ leitura, divergencias }) {
  if (!leitura) return null

  const origens = Object.values(leitura.origens)
  const lidos = origens.filter((o) => o.origem === 'documento').length
  const sugeridos = origens.length - lidos
  const nadaLido = origens.length === 0
  const formato = leitura.origem.toUpperCase()
  const descricaoDocumento = leitura.tipoDocumento ? `${formato} · ${leitura.tipoDocumento}` : formato

  return (
    <section
      aria-label="Resultado da leitura automática"
      className={cn(
        'rounded-lg border px-5 py-4',
        nadaLido ? 'border-warning/30 bg-warning-soft' : 'border-primary/20 bg-primary-soft/50',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-md',
            nadaLido ? 'bg-surface text-warning-fg' : 'bg-surface text-primary',
          )}
        >
          {nadaLido ? <TriangleAlert className="size-4" aria-hidden="true" /> : <ScanText className="size-4" aria-hidden="true" />}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="text-sm font-semibold text-fg">
            {nadaLido ? 'Não foi possível extrair dados do documento' : `Leitura automática concluída (${descricaoDocumento})`}
          </h3>
          <p className="text-[13px] text-fg-muted">
            {nadaLido
              ? 'Preencha os campos manualmente.'
              : `${plural(lidos, 'campo preenchido', 'campos preenchidos')} a partir do documento` +
                (sugeridos ? ` e ${plural(sugeridos, 'sugerido', 'sugeridos')} pelo histórico` : '') +
                '. Confira cada campo marcado antes de continuar.'}
          </p>

          {leitura.historico && (
            <p className="flex items-start gap-1.5 text-xs text-fg-muted">
              <History className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Sugestões baseadas em {plural(leitura.historico.total, 'nota anterior', 'notas anteriores')} de{' '}
                <span className="font-mono">{leitura.historico.fornecedor}</span> — a mais recente, NF{' '}
                {leitura.historico.numeroNf}, recebida em {formatarData(leitura.historico.recebidoEm)}.
              </span>
            </p>
          )}

          {leitura.chaveAcesso && (
            <p className="flex items-start gap-1.5 text-xs text-fg-muted">
              <KeyRound className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Chave de acesso: <span className="break-all font-mono text-fg">{formatarChaveAcesso(leitura.chaveAcesso)}</span>
              </span>
            </p>
          )}

          {(divergencias.length > 0 || leitura.avisos.length > 0) && (
            <ul className="space-y-1 pt-1">
              {divergencias.map((texto) => (
                <li key={texto} role="alert" className="flex items-start gap-1.5 text-xs font-medium text-danger-fg">
                  <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                  {texto}
                </li>
              ))}
              {leitura.avisos.map((texto) => (
                <li key={texto} className="flex items-start gap-1.5 text-xs text-warning-fg">
                  <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
                  {texto}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}
