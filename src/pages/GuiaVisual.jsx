import { useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeft, Bell, Copy, FileText, Monitor, Moon, Plus, Sun, Trash2 } from 'lucide-react'
import { Link } from 'react-router'
import { Logo } from '../components/brand/Logo.jsx'
import { Badge } from '../components/ui/Badge.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card.jsx'
import { Field } from '../components/ui/Field.jsx'
import { Input } from '../components/ui/Input.jsx'
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx'
import { Select } from '../components/ui/Select.jsx'
import { useTheme } from '../hooks/useTheme.js'
import { DEPARTAMENTOS } from '../models/departamentos.js'
import { STATUS_DOCUMENTO } from '../models/status.js'

/*
 * Guia visual (rota /guia-visual, fora do menu): referência da identidade visual
 * e dos componentes base, construída na Etapa 1. Útil na apresentação do TCC.
 */

const OPCOES_TEMA = [
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
  { value: 'system', label: 'Sistema', icon: Monitor },
]

const GRUPOS_DE_COR = [
  {
    titulo: 'Base',
    cores: [
      ['Fundo', '--canvas'],
      ['Superfície', '--surface'],
      ['Superfície suave', '--surface-muted'],
      ['Borda', '--line'],
      ['Texto', '--fg'],
      ['Texto secundário', '--fg-muted'],
    ],
  },
  {
    titulo: 'Marca e ação',
    cores: [
      ['Institucional', '--brand'],
      ['Ação', '--primary'],
      ['Ação suave', '--primary-soft'],
    ],
  },
  {
    titulo: 'Estados',
    cores: [
      ['Sucesso', '--success'],
      ['Pendência', '--warning'],
      ['Erro', '--danger'],
    ],
  },
  {
    titulo: 'Departamentos',
    cores: DEPARTAMENTOS.map((d) => [d.sigla, d.cor.slice(4, -1)]),
  },
]

const FILIAIS_EXEMPLO = [
  ['SSA', 'Salvador'],
  ['MAO', 'Manaus'],
  ['REC', 'Recife'],
  ['SEDE', 'Sede Administrativa Recife'],
  ['HQ2', 'Sede Administrativa São Paulo'],
]

const NOMENCLATURA_EXEMPLO = 'SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf'

function Swatch({ nome, token }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className="size-9 shrink-0 rounded-md ring-1 ring-line ring-inset"
        style={{ backgroundColor: `var(${token})` }}
      />
      <div className="min-w-0">
        <p className="truncate text-[13px] font-medium text-fg">{nome}</p>
        <p className="truncate font-mono text-[11px] text-fg-muted">{token}</p>
      </div>
    </div>
  )
}

export default function GuiaVisual() {
  const { theme, setTheme } = useTheme()
  const [referencia, setReferencia] = useState('OC')
  const [pagamento, setPagamento] = useState('BB')
  const [carregando, setCarregando] = useState(false)

  function simularProcessamento() {
    setCarregando(true)
    setTimeout(() => {
      setCarregando(false)
      toast.success('Documento classificado e organizado com sucesso.', {
        description: NOMENCLATURA_EXEMPLO,
      })
    }, 1200)
  }

  async function copiarNomenclatura() {
    try {
      await navigator.clipboard.writeText(NOMENCLATURA_EXEMPLO)
      toast.success('Nomenclatura copiada.')
    } catch {
      toast.error('Não foi possível copiar. Selecione o texto manualmente.')
    }
  }

  return (
    <div className="min-h-screen">
      <title>Guia visual · NEXUS NF</title>
      <header className="sticky top-0 z-10 border-b border-line bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <div className="flex items-center gap-3">
            <SegmentedControl
              aria-label="Tema da interface"
              size="sm"
              options={OPCOES_TEMA}
              value={theme}
              onChange={setTheme}
            />
            <Link
              to="/"
              className="hidden items-center gap-1.5 text-[13px] font-medium text-primary hover:underline sm:flex"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar ao sistema
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl animate-fade-in space-y-6 px-4 py-8 sm:px-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-primary">Etapa 1</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-brand">Guia visual</h1>
          <p className="mt-1 text-fg-muted">
            Tokens de design e componentes base do NEXUS NF, usados em todas as telas do sistema.
          </p>
        </div>

        {/* Cores */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Paleta</CardTitle>
              <CardDescription>Cores semânticas — mudam automaticamente com o tema.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {GRUPOS_DE_COR.map((grupo) => (
              <div key={grupo.titulo} className="space-y-3">
                <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">{grupo.titulo}</p>
                {grupo.cores.map(([nome, token]) => (
                  <Swatch key={token} nome={nome} token={token} />
                ))}
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Tipografia */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Tipografia</CardTitle>
                <CardDescription>Inter para a interface, JetBrains Mono para dados técnicos.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-2xl font-semibold tracking-tight text-brand">Visão Geral</p>
                <p className="text-xs text-fg-subtle">Título de página · 24px semibold</p>
              </div>
              <div>
                <p className="text-base font-semibold">Atividades recentes</p>
                <p className="text-xs text-fg-subtle">Título de seção · 16px semibold</p>
              </div>
              <div>
                <p>Acompanhe e gerencie o processamento de documentos fiscais.</p>
                <p className="text-xs text-fg-subtle">Corpo · 14px regular</p>
              </div>
              <div>
                <p className="text-3xl font-semibold tracking-tight">1.284</p>
                <p className="text-xs text-fg-subtle">Indicador · 30px semibold</p>
              </div>
              <div>
                <p className="break-all font-mono text-[13px]">{NOMENCLATURA_EXEMPLO}</p>
                <p className="text-xs text-fg-subtle">Nomenclatura · JetBrains Mono 13px</p>
              </div>
            </CardContent>
          </Card>

          {/* Botões e status */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Ações e status</CardTitle>
                <CardDescription>Botões compactos, selos de status e departamentos.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <Button loading={carregando} onClick={simularProcessamento}>
                  {carregando ? 'Processando…' : 'Confirmar processamento'}
                </Button>
                <Button variant="secondary">
                  <Plus /> Adicionar filial
                </Button>
                <Button variant="ghost">Cancelar</Button>
                <Button variant="danger" size="sm">
                  <Trash2 /> Remover
                </Button>
                <Button variant="secondary" size="icon" aria-label="Notificações">
                  <Bell />
                </Button>
                <Button disabled>Desabilitado</Button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Status do documento</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(STATUS_DOCUMENTO).map(([valor, status]) => (
                    <Badge key={valor} tone={status.tom} dot>
                      {status.rotulo}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">Departamentos</p>
                <div className="flex flex-wrap gap-2">
                  {DEPARTAMENTOS.map((d) => (
                    <span
                      key={d.sigla}
                      className="inline-flex items-center gap-2 rounded-md border border-line px-2.5 py-1 text-[13px]"
                    >
                      <span className="size-2 rounded-sm" style={{ backgroundColor: d.cor }} aria-hidden="true" />
                      <span className="font-semibold">{d.sigla}</span>
                      <span className="text-fg-muted">{d.nome}</span>
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Formulário + prévia */}
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Controles de formulário</CardTitle>
                <CardDescription>Campos, seleção e estados de validação.</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <Field label="Número da Nota Fiscal" htmlFor="gv-nf" hint="Apenas números." required>
                <Input id="gv-nf" inputMode="numeric" placeholder="Ex.: 123456" aria-describedby="gv-nf-msg" />
              </Field>
              <Field label="Filial de destino" htmlFor="gv-filial" required>
                <Select id="gv-filial" defaultValue="" placeholder="Selecione a filial">
                  {FILIAIS_EXEMPLO.map(([sigla, nome]) => (
                    <option key={sigla} value={sigla}>
                      {sigla} — {nome}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="CNPJ do emitente" htmlFor="gv-cnpj" error="CNPJ inválido. Verifique os dígitos." required>
                <Input id="gv-cnpj" invalid defaultValue="12.345.678/0001-00" aria-describedby="gv-cnpj-msg" />
              </Field>
              <Field label="Campo desabilitado" htmlFor="gv-dis">
                <Input id="gv-dis" disabled defaultValue="Preenchido automaticamente" />
              </Field>
              <Field label="Tipo de referência">
                <SegmentedControl
                  aria-label="Tipo de referência"
                  options={[
                    { value: 'OC', label: 'OC — Ordem de Compra' },
                    { value: 'CTT', label: 'CTT — Contrato' },
                  ]}
                  value={referencia}
                  onChange={setReferencia}
                />
              </Field>
              <Field label="Forma de pagamento">
                <SegmentedControl
                  aria-label="Forma de pagamento"
                  options={[
                    { value: 'BB', label: 'BB — Boleto' },
                    { value: 'DB', label: 'DB — Depósito' },
                  ]}
                  value={pagamento}
                  onChange={setPagamento}
                />
              </Field>
            </CardContent>
          </Card>

          <Card className="self-start">
            <CardHeader>
              <div>
                <CardTitle>Prévia da nomenclatura</CardTitle>
                <CardDescription>Amostra do estilo do card principal da Etapa 4.</CardDescription>
              </div>
              <Badge tone="success" dot>
                Válido
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3 rounded-md border border-line bg-surface-muted p-3">
                <FileText className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                <p className="break-all font-mono text-[13px] leading-relaxed text-fg">{NOMENCLATURA_EXEMPLO}</p>
              </div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] text-fg-muted">
                  Destino: <span className="font-mono text-fg">/DOCUMENTOS/OPE/SSA/</span>
                </p>
                <Button variant="secondary" size="sm" onClick={copiarNomenclatura}>
                  <Copy /> Copiar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
