import { cn } from '../../utils/cn.js'
import { Select } from '../ui/Select.jsx'

/**
 * Select compacto de filtro, com rótulo acima.
 * Fica destacado quando há um valor escolhido, para o usuário perceber filtros ativos.
 *
 * @param {{ valor: string, rotulo: string }[]} opcoes
 * @param {string} [todos]  Texto da opção "sem filtro" (valor vazio). Omitir quando não existe.
 * @param {string} [padrao] Valor considerado "sem filtro" (para o destaque). Padrão: ''.
 */
export function FiltroSelect({ id, rotulo, valor, onChange, opcoes, todos, padrao = '', className }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <label htmlFor={id} className="text-xs font-medium text-fg-muted">
        {rotulo}
      </label>
      <Select
        id={id}
        value={valor}
        onChange={(event) => onChange(event.target.value)}
        className={cn('h-8 text-[13px]', valor !== padrao && 'border-primary/40 bg-primary-soft/40')}
      >
        {todos !== undefined && <option value="">{todos}</option>}
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </Select>
    </div>
  )
}
