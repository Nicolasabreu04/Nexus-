import { useState } from 'react'
import { Check, Monitor, Moon, SlidersHorizontal, Sun } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../../components/ui/Button.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx'
import { usePreferencias } from '../../hooks/usePreferencias.js'
import { useTheme } from '../../hooks/useTheme.js'
import { FORMATOS_DATA, PREFERENCIAS_PADRAO } from '../../models/preferencias.js'
import { cn } from '../../utils/cn.js'
import { formatarData } from '../../utils/formatters.js'
import { LinhaConfiguracao, SecaoConfiguracao } from './SecaoConfiguracao.jsx'

const OPCOES_TEMA = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
]

const LIMITE_NOME = 30

function NomeDoSistema() {
  const { preferencias, atualizarPreferencias } = usePreferencias()
  const [texto, setTexto] = useState(preferencias.nomeSistema)
  const nome = texto.trim()
  const invalido = nome.length < 2
  const alterado = nome !== preferencias.nomeSistema

  function salvar(event) {
    event.preventDefault()
    if (invalido || !alterado) return
    atualizarPreferencias({ nomeSistema: nome })
    toast.success('Nome do sistema atualizado', { description: 'Exibido na barra lateral e no título da aba.' })
  }

  function restaurar() {
    setTexto(PREFERENCIAS_PADRAO.nomeSistema)
    atualizarPreferencias({ nomeSistema: PREFERENCIAS_PADRAO.nomeSistema })
  }

  return (
    <form onSubmit={salvar} className="space-y-1.5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="nome-sistema"
          value={texto}
          maxLength={LIMITE_NOME}
          onChange={(event) => setTexto(event.target.value)}
          invalid={invalido}
          aria-describedby="nome-sistema-msg"
          aria-label="Nome do sistema"
          className="sm:max-w-xs"
        />
        <div className="flex gap-2">
          <Button type="submit" variant="secondary" disabled={invalido || !alterado}>
            Salvar
          </Button>
          {preferencias.nomeSistema !== PREFERENCIAS_PADRAO.nomeSistema && (
            <Button variant="ghost" onClick={restaurar}>
              Restaurar padrão
            </Button>
          )}
        </div>
      </div>
      <p id="nome-sistema-msg" className={cn('text-xs', invalido ? 'text-danger-fg' : 'text-fg-muted')}>
        {invalido ? 'Use ao menos 2 caracteres.' : `${nome.length}/${LIMITE_NOME} caracteres`}
      </p>
    </form>
  )
}

function FormatoDeData() {
  const { preferencias, atualizarPreferencias } = usePreferencias()
  const hoje = new Date()

  function escolher(formatoData) {
    if (formatoData === preferencias.formatoData) return
    atualizarPreferencias({ formatoData })
    toast.success('Formato de data atualizado', { description: `Exemplo: ${formatarData(hoje, formatoData)}` })
  }

  return (
    <div role="radiogroup" aria-label="Formato de data" className="grid gap-2 sm:grid-cols-3">
      {FORMATOS_DATA.map((formato) => {
        const ativo = formato.valor === preferencias.formatoData
        return (
          <button
            key={formato.valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => escolher(formato.valor)}
            className={cn(
              'relative rounded-lg border px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25',
              ativo ? 'border-primary bg-primary-soft/50' : 'border-line hover:border-line-strong',
            )}
          >
            {ativo && <Check className="absolute right-3 top-3 size-4 text-primary" aria-hidden="true" />}
            <p className="font-mono text-[13px] font-semibold text-fg">{formatarData(hoje, formato.valor)}</p>
            <p className="mt-0.5 text-xs text-fg-muted">
              {formato.rotulo} · {formato.descricao}
            </p>
          </button>
        )
      })}
    </div>
  )
}

/** Seção "Preferências gerais": nome do sistema, formato de data e tema. */
export function PreferenciasGerais() {
  const { theme, setTheme } = useTheme()

  return (
    <SecaoConfiguracao
      id="preferencias"
      icon={SlidersHorizontal}
      titulo="Preferências gerais"
      descricao="Ajustes de exibição. Ficam salvos neste navegador."
    >
      <LinhaConfiguracao titulo="Nome do sistema" descricao="Exibido na barra lateral e no título da aba do navegador.">
        <NomeDoSistema />
      </LinhaConfiguracao>
      <LinhaConfiguracao
        titulo="Formato de data"
        descricao="Como as datas aparecem nas telas. O nome dos arquivos usa sempre DD.MM.AAAA, conforme o padrão de nomenclatura."
      >
        <FormatoDeData />
      </LinhaConfiguracao>
      <LinhaConfiguracao titulo="Tema" descricao="Claro, escuro ou igual ao do sistema operacional.">
        <SegmentedControl aria-label="Tema da interface" options={OPCOES_TEMA} value={theme} onChange={setTheme} />
      </LinhaConfiguracao>
    </SecaoConfiguracao>
  )
}
