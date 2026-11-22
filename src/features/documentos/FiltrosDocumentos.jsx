import { CalendarClock, FilterX, X } from 'lucide-react'
import { FiltroSelect } from '../../components/forms/FiltroSelect.jsx'
import { PeriodoPersonalizado } from '../../components/forms/PeriodoPersonalizado.jsx'
import { HeaderSearch } from '../../components/header/HeaderSearch.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { FORMAS_PAGAMENTO, TIPOS_REFERENCIA } from '../../models/referencias.js'
import { PERIODOS } from '../../utils/periodos.js'
import { OPCOES_STATUS, OPCOES_VENCIMENTO } from './filtrosDocumentos.js'

const OPCOES_DEPARTAMENTO = DEPARTAMENTOS.map((d) => ({ valor: d.sigla, rotulo: `${d.sigla} — ${d.nome}` }))
const OPCOES_REFERENCIA = TIPOS_REFERENCIA.map((t) => ({ valor: t.sigla, rotulo: `${t.sigla} — ${t.nome}` }))
const OPCOES_PAGAMENTO = FORMAS_PAGAMENTO.map((p) => ({ valor: p.sigla, rotulo: `${p.sigla} — ${p.nome}` }))

/** Barra de filtros da lista de documentos. */
export function FiltrosDocumentos({ filtros, opcoes, ativos, onFiltrar, onLimpar }) {
  const vencimento = OPCOES_VENCIMENTO.find((o) => o.valor === filtros.vencimento)

  return (
    <div className="space-y-3 border-b border-line px-5 py-4">
      <HeaderSearch placeholder="Buscar pelo número da NF…" className="md:hidden" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
        <FiltroSelect
          id="filtro-filial"
          rotulo="Filial"
          todos="Todas"
          opcoes={opcoes.filiais}
          valor={filtros.filial}
          onChange={(filial) => onFiltrar({ filial })}
        />
        <FiltroSelect
          id="filtro-departamento"
          rotulo="Departamento"
          todos="Todos"
          opcoes={OPCOES_DEPARTAMENTO}
          valor={filtros.departamento}
          onChange={(departamento) => onFiltrar({ departamento })}
        />
        <FiltroSelect
          id="filtro-fornecedor"
          rotulo="Fornecedor"
          todos="Todos"
          opcoes={opcoes.fornecedores}
          valor={filtros.fornecedor}
          onChange={(fornecedor) => onFiltrar({ fornecedor })}
        />
        <FiltroSelect
          id="filtro-referencia"
          rotulo="Tipo de referência"
          todos="Todos"
          opcoes={OPCOES_REFERENCIA}
          valor={filtros.tipoReferencia}
          onChange={(tipoReferencia) => onFiltrar({ tipoReferencia })}
        />
        <FiltroSelect
          id="filtro-pagamento"
          rotulo="Pagamento"
          todos="Todos"
          opcoes={OPCOES_PAGAMENTO}
          valor={filtros.pagamento}
          onChange={(pagamento) => onFiltrar({ pagamento })}
        />
        <FiltroSelect
          id="filtro-status"
          rotulo="Status"
          todos="Todos"
          opcoes={OPCOES_STATUS}
          valor={filtros.status}
          onChange={(status) => onFiltrar({ status })}
        />
        <FiltroSelect
          id="filtro-periodo"
          rotulo="Período de recebimento"
          opcoes={PERIODOS}
          padrao="tudo"
          valor={filtros.periodo}
          onChange={(periodo) => onFiltrar(periodo === 'personalizado' ? { periodo } : { periodo, de: '', ate: '' })}
        />
      </div>

      {filtros.periodo === 'personalizado' && (
        <PeriodoPersonalizado
          de={filtros.de}
          ate={filtros.ate}
          onChange={onFiltrar}
          rotulos={{ de: 'Recebidos a partir de', ate: 'Recebidos até' }}
        />
      )}

      {(ativos > 0 || vencimento) && (
        <div className="flex flex-wrap items-center gap-2">
          {vencimento && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft py-0.5 pl-2.5 pr-1 text-xs font-medium text-warning-fg ring-1 ring-inset ring-warning/25">
              <CalendarClock className="size-3.5" aria-hidden="true" />
              {vencimento.rotulo}
              <button
                type="button"
                onClick={() => onFiltrar({ vencimento: '' })}
                aria-label="Remover filtro de vencimento"
                className="grid size-5 place-items-center rounded-full hover:bg-warning/15"
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </span>
          )}
          {ativos > 0 && (
            <Button variant="ghost" size="sm" onClick={onLimpar} className="text-primary hover:text-primary">
              <FilterX />
              Limpar filtros ({ativos})
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
