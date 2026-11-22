import { Fragment } from 'react'
import { Check, Circle, CircleCheck, Copy, FileText, FolderOpen } from 'lucide-react'
import { useCopiar } from '../../hooks/useCopiar.js'
import { cn } from '../../utils/cn.js'
import { Badge } from '../ui/Badge.jsx'
import { Button } from '../ui/Button.jsx'
import { Card } from '../ui/Card.jsx'

/**
 * Prévia da nomenclatura, atualizada a cada alteração do formulário.
 * Segmentos ainda não preenchidos aparecem em cinza com o modelo (ex.: NF000000).
 *
 * @param {{ chave, rotulo, valor, modelo }[]} segmentos  Saída de montarSegmentosNomenclatura()
 * @param {string} separador  Separador do layout de renomeação vigente.
 * @param {boolean} valido  Formulário inteiro válido (não só a nomenclatura).
 */
export function NomenclaturaPreview({ segmentos, separador = '-', extensao, pastaDestino, nomeFinal, valido }) {
  const { copiado, copiar } = useCopiar()
  const preenchidos = segmentos.filter((s) => s.valor).length

  return (
    <Card className="overflow-hidden border-primary/30">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-primary-soft/50 px-5 py-3.5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
          <FileText className="size-4 text-primary" aria-hidden="true" />
          Prévia da nomenclatura
        </h3>
        <Badge tone={valido ? 'success' : 'warning'} dot>
          {valido ? 'Válido' : 'Incompleto'}
        </Badge>
      </div>

      <div className="space-y-4 p-5">
        <div className="rounded-md border border-line bg-surface-muted px-3.5 py-3">
          <p className="break-all font-mono text-[13px] leading-relaxed" aria-label={nomeFinal ?? 'Nomenclatura incompleta'}>
            {segmentos.map((segmento, indice) => (
              <Fragment key={segmento.chave}>
                {indice > 0 && <span className="text-fg-subtle">{separador}</span>}
                <span
                  className={cn(
                    'transition-colors duration-200',
                    segmento.valor ? 'font-medium text-fg' : 'text-fg-subtle',
                  )}
                >
                  {segmento.valor ?? segmento.modelo}
                </span>
              </Fragment>
            ))}
            <span className="text-fg-muted">.{extensao}</span>
          </p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-fg-muted">
            <span className="font-semibold tabular-nums text-fg">{preenchidos}</span> de {segmentos.length} partes
          </p>
          <Button variant="secondary" size="sm" disabled={!nomeFinal} onClick={() => copiar(nomeFinal)}>
            {copiado ? <Check /> : <Copy />}
            {copiado ? 'Copiado' : 'Copiar'}
          </Button>
        </div>

        <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5" aria-label="Partes da nomenclatura">
          {segmentos.map((segmento) => (
            <li key={segmento.chave} className="flex items-center gap-1.5 text-xs">
              {segmento.valor ? (
                <CircleCheck className="size-3.5 shrink-0 text-success" aria-label="Preenchido" />
              ) : (
                <Circle className="size-3.5 shrink-0 text-fg-subtle" aria-label="Pendente" />
              )}
              <span className={segmento.valor ? 'text-fg' : 'text-fg-muted'}>{segmento.rotulo}</span>
            </li>
          ))}
        </ul>

        <div className="border-t border-line pt-4">
          <p className="text-xs font-medium text-fg-muted">Destino previsto</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-[13px] text-fg">
            <FolderOpen className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
            <span className="break-all">{pastaDestino}</span>
          </p>
        </div>
      </div>
    </Card>
  )
}
