import { useState } from 'react'
import { brParaIso, isoParaBr } from '../../utils/datas.js'
import { DateInput } from '../ui/DateInput.jsx'

/**
 * Datas "de" e "até" de um filtro de período personalizado.
 * O texto digitado fica no estado local (pode estar incompleto); `onChange` só
 * recebe a data quando ela é válida, em 'AAAA-MM-DD' (ou '' quando apagada).
 *
 * @param {{ de: string, ate: string }} rotulos
 */
export function PeriodoPersonalizado({ de, ate, onChange, rotulos = { de: 'De', ate: 'Até' } }) {
  const [texto, setTexto] = useState({ de: isoParaBr(de), ate: isoParaBr(ate) })

  function alterar(campo, valor) {
    setTexto((atual) => ({ ...atual, [campo]: valor }))
    const iso = brParaIso(valor)
    if (iso || valor === '') onChange({ [campo]: iso ?? '' })
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:max-w-md">
      {['de', 'ate'].map((campo) => (
        <div key={campo} className="flex flex-col gap-1">
          <label htmlFor={`periodo-${campo}`} className="text-xs font-medium text-fg-muted">
            {rotulos[campo]}
          </label>
          <DateInput
            id={`periodo-${campo}`}
            value={texto[campo]}
            onChange={(valor) => alterar(campo, valor)}
            className="h-8 text-[13px]"
          />
        </div>
      ))}
    </div>
  )
}
