import { FilterX } from 'lucide-react'
import { FiltroSelect } from '../../components/forms/FiltroSelect.jsx'
import { PeriodoPersonalizado } from '../../components/forms/PeriodoPersonalizado.jsx'
import { HeaderSearch } from '../../components/header/HeaderSearch.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { PERIODOS } from '../../utils/periodos.js'
import { OPCOES_OPERACAO, OPCOES_RESULTADO } from './filtrosHistorico.js'

const OPCOES_DEPARTAMENTO = DEPARTAMENTOS.map((d) => ({ valor: d.sigla, rotulo: `${d.sigla} — ${d.nome}` }))

/** Barra de filtros do histórico: período, filial, departamento, operação e resultado. */
export function FiltrosHistorico({ filtros, opcoesFiliais, ativos, onFiltrar, onLimpar }) {
  return (
    <div className="space-y-3 border-b border-line px-5 py-4">
      <HeaderSearch placeholder="Buscar documento…" className="md:hidden" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <FiltroSelect
          id="historico-periodo"
          rotulo="Período"
          opcoes={PERIODOS}
          padrao="30d"
          valor={filtros.periodo}
          onChange={(periodo) => onFiltrar(periodo === 'personalizado' ? { periodo } : { periodo, de: '', ate: '' })}
        />
        <FiltroSelect
          id="historico-filial"
          rotulo="Filial"
          todos="Todas"
          opcoes={opcoesFiliais}
          valor={filtros.filial}
          onChange={(filial) => onFiltrar({ filial })}
        />
        <FiltroSelect
          id="historico-departamento"
          rotulo="Departamento"
          todos="Todos"
          opcoes={OPCOES_DEPARTAMENTO}
          valor={filtros.departamento}
          onChange={(departamento) => onFiltrar({ departamento })}
        />
        <FiltroSelect
          id="historico-operacao"
          rotulo="Operação"
          todos="Todas"
          opcoes={OPCOES_OPERACAO}
          valor={filtros.operacao}
          onChange={(operacao) => onFiltrar({ operacao })}
        />
        <FiltroSelect
          id="historico-resultado"
          rotulo="Resultado"
          todos="Todos"
          opcoes={OPCOES_RESULTADO}
          valor={filtros.resultado}
          onChange={(resultado) => onFiltrar({ resultado })}
        />
      </div>

      {filtros.periodo === 'personalizado' && (
        <PeriodoPersonalizado de={filtros.de} ate={filtros.ate} onChange={onFiltrar} />
      )}

      {ativos > 0 && (
        <Button variant="ghost" size="sm" onClick={onLimpar} className="text-primary hover:text-primary">
          <FilterX />
          Limpar filtros ({ativos})
        </Button>
      )}
    </div>
  )
}
