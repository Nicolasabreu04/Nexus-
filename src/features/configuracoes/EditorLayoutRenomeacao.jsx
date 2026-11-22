import { useState } from 'react'
import { ArrowDown, ArrowUp, Lock, RotateCcw, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '../../components/ui/Button.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx'
import { Select } from '../../components/ui/Select.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import {
  CHAVES_SEGMENTOS,
  EXEMPLO_NOMENCLATURA,
  FORMATOS_VENCIMENTO,
  MODELO_NOMENCLATURA_PADRAO,
  SEGMENTOS_NOMENCLATURA,
  SEPARADORES,
} from '../../models/nomenclatura.js'
import { modeloNomenclaturaSchema } from '../../schemas/nomenclaturaSchema.js'
import { ErroDeNegocio } from '../../services/api/erros.js'
import { salvarModeloNomenclatura } from '../../services/nomenclaturaService.js'
import { cn } from '../../utils/cn.js'
import { formatarNumero } from '../../utils/formatters.js'
import { gerarNomenclatura, montarSegmentosNomenclatura } from '../../utils/nomenclatura.js'

/**
 * Estado de edição: todas as partes, na ordem, com a marcação de "incluída".
 * As partes incluídas formam o nome; as demais ficam no fim da lista, disponíveis.
 */
function paraEdicao(modelo) {
  const incluidas = modelo.segmentos.map((chave) => ({ chave, incluido: true }))
  const restantes = CHAVES_SEGMENTOS.filter((chave) => !modelo.segmentos.includes(chave)).map((chave) => ({
    chave,
    incluido: false,
  }))
  return {
    itens: [...incluidas, ...restantes],
    separador: modelo.separador,
    prefixoNf: modelo.prefixoNf,
    formatoVencimento: modelo.formatoVencimento,
  }
}

const paraModelo = (edicao) => ({
  segmentos: edicao.itens.filter((item) => item.incluido).map((item) => item.chave),
  separador: edicao.separador,
  prefixoNf: edicao.prefixoNf,
  formatoVencimento: edicao.formatoVencimento,
})

function Conteudo({ modeloAtual, onSalvo, onCancelar }) {
  const { usuario } = useAuth()
  const [edicao, setEdicao] = useState(() => paraEdicao(modeloAtual))
  const [salvando, setSalvando] = useState(false)

  const proposto = paraModelo(edicao)
  const validacao = modeloNomenclaturaSchema.safeParse(proposto)
  const erro = validacao.success ? null : validacao.error.issues[0].message
  const segmentosExemplo = montarSegmentosNomenclatura(EXEMPLO_NOMENCLATURA, proposto)
  const alterado = JSON.stringify(proposto) !== JSON.stringify(paraModelo(paraEdicao(modeloAtual)))

  const atualizar = (alteracoes) => setEdicao((atual) => ({ ...atual, ...alteracoes }))

  function mover(indice, direcao) {
    const itens = [...edicao.itens]
    const [movido] = itens.splice(indice, 1)
    itens.splice(indice + direcao, 0, movido)
    atualizar({ itens })
  }

  function alternar(indice) {
    atualizar({ itens: edicao.itens.map((item, i) => (i === indice ? { ...item, incluido: !item.incluido } : item)) })
  }

  async function salvar() {
    setSalvando(true)
    try {
      const salvo = await salvarModeloNomenclatura(proposto, usuario.nome)
      toast.success('Layout da renomeação atualizado', {
        description: `Versão ${salvo.versao} — vale para as próximas notas processadas.`,
      })
      onSalvo()
    } catch (e) {
      toast.error('Não foi possível salvar o layout', {
        description: e instanceof ErroDeNegocio ? e.message : 'Tente novamente.',
      })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="space-y-5 pb-1">
      {/* Prévia ao vivo */}
      <div className="rounded-lg border border-primary/30 bg-primary-soft/40 px-4 py-3">
        <p className="text-xs font-medium text-fg-muted">Prévia com o exemplo do projeto</p>
        <p className="mt-1 break-all font-mono text-[13px] font-semibold text-fg">
          {validacao.success ? gerarNomenclatura({ ...EXEMPLO_NOMENCLATURA, extensao: 'pdf' }, proposto) : '—'}
        </p>
      </div>

      {/* Ordem e partes */}
      <div>
        <h3 className="text-[13px] font-semibold text-fg">Partes do nome e ordem</h3>
        <p className="mt-0.5 text-xs text-fg-muted">Marque as partes que entram no nome e use as setas para ordenar.</p>
        <ol className="mt-2 divide-y divide-line rounded-lg border border-line">
          {edicao.itens.map((item, indice) => {
            const info = SEGMENTOS_NOMENCLATURA[item.chave]
            const exemplo = segmentosExemplo.find((s) => s.chave === item.chave)?.valor
            const posicao = edicao.itens.slice(0, indice + 1).filter((i) => i.incluido).length
            return (
              <li key={item.chave} className={cn('flex items-center gap-3 px-3 py-2', !item.incluido && 'bg-surface-muted/50')}>
                <span className="w-5 text-center text-xs tabular-nums text-fg-subtle">{item.incluido ? posicao : '–'}</span>
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={item.incluido}
                    disabled={info.obrigatorio}
                    onChange={() => alternar(indice)}
                    className="size-4 shrink-0 accent-primary disabled:cursor-not-allowed"
                  />
                  <span className="min-w-0">
                    <span className={cn('block text-[13px] font-medium', item.incluido ? 'text-fg' : 'text-fg-muted')}>
                      {info.rotulo}
                      {info.obrigatorio && <Lock className="ml-1.5 inline size-3 text-fg-subtle" aria-label="Obrigatória" />}
                    </span>
                    <span className="block truncate text-xs text-fg-muted">{info.origem}</span>
                  </span>
                </label>
                <span className="hidden shrink-0 font-mono text-xs text-primary sm:inline">{item.incluido ? exemplo : ''}</span>
                <div className="flex shrink-0">
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={indice === 0}
                    onClick={() => mover(indice, -1)}
                    aria-label={`Mover ${info.rotulo} para cima`}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    disabled={indice === edicao.itens.length - 1}
                    onClick={() => mover(indice, 1)}
                    aria-label={`Mover ${info.rotulo} para baixo`}
                  >
                    <ArrowDown />
                  </Button>
                </div>
              </li>
            )
          })}
        </ol>
      </div>

      {/* Formatação */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5 sm:col-span-3">
          <span className="text-[13px] font-medium text-fg">Separador entre as partes</span>
          <SegmentedControl
            aria-label="Separador entre as partes"
            options={SEPARADORES.map((s) => ({ value: s.valor, label: s.rotulo }))}
            value={edicao.separador}
            onChange={(separador) => atualizar({ separador })}
            className="flex w-full sm:w-auto"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="prefixo-nf" className="text-[13px] font-medium text-fg">
            Prefixo do número da NF
          </label>
          <Input
            id="prefixo-nf"
            value={edicao.prefixoNf}
            onChange={(event) => atualizar({ prefixoNf: event.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5) })}
            placeholder="Sem prefixo"
            className="font-mono"
          />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="formato-vencimento" className="text-[13px] font-medium text-fg">
            Formato da data de vencimento
          </label>
          <Select
            id="formato-vencimento"
            value={edicao.formatoVencimento}
            onChange={(event) => atualizar({ formatoVencimento: event.target.value })}
          >
            {FORMATOS_VENCIMENTO.map((f) => (
              <option key={f.valor} value={f.valor}>
                {f.valor}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {erro && (
        <p role="alert" className="text-[13px] font-medium text-danger-fg">
          {erro}
        </p>
      )}

      <p className="flex items-start gap-2 rounded-lg bg-warning-soft px-3.5 py-3 text-xs leading-relaxed text-warning-fg">
        <TriangleAlert className="mt-px size-4 shrink-0" aria-hidden="true" />
        <span>
          O novo layout vale para as notas processadas a partir de agora. Os{' '}
          {formatarNumero(modeloAtual.documentosNomeados ?? 0)} documentos já organizados mantêm o nome atual — cada um
          registra a versão do layout usada.
        </span>
      </p>

      <div className="-mx-5 flex flex-col-reverse gap-2 border-t border-line px-5 pt-4 sm:flex-row sm:justify-between">
        <Button variant="ghost" onClick={() => setEdicao(paraEdicao(MODELO_NOMENCLATURA_PADRAO))} disabled={salvando}>
          <RotateCcw />
          Usar o padrão original
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="secondary" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </Button>
          <Button onClick={salvar} loading={salvando} disabled={!validacao.success || !alterado}>
            Salvar novo layout
          </Button>
        </div>
      </div>
    </div>
  )
}

/** Modal para ajustar o layout da renomeação (ordem, partes, separador, prefixo e data). */
export function EditorLayoutRenomeacao({ aberto, modeloAtual, onSalvo, onFechar }) {
  return (
    <Modal
      open={aberto}
      onClose={onFechar}
      size="lg"
      title="Ajustar layout da renomeação"
      description="Defina como o nome dos arquivos é montado. Use quando a empresa solicitar um novo padrão."
    >
      {aberto && modeloAtual && <Conteudo modeloAtual={modeloAtual} onSalvo={onSalvo} onCancelar={onFechar} />}
    </Modal>
  )
}
