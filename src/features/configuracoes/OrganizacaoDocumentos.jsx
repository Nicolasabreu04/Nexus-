import { ChevronRight, Folder, FolderOpen, FolderTree, Lock } from 'lucide-react'
import { Skeleton } from '../../components/ui/Skeleton.jsx'
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { formatarNumero } from '../../utils/formatters.js'
import { LayoutRenomeacao } from './LayoutRenomeacao.jsx'
import { LinhaConfiguracao, SecaoConfiguracao } from './SecaoConfiguracao.jsx'

const AvisoFixo = ({ children }) => (
  <p className="flex items-start gap-1.5 text-xs text-fg-muted">
    <Lock className="mt-px size-3.5 shrink-0" aria-hidden="true" />
    {children}
  </p>
)

/** Quantidade de documentos processados (já movidos) por departamento e filial. */
function contarPorPasta(documentos) {
  const contagem = {}
  for (const d of documentos) {
    if (d.status !== 'processado') continue
    contagem[d.departamento] ??= {}
    contagem[d.departamento][d.filial] = (contagem[d.departamento][d.filial] ?? 0) + 1
  }
  return contagem
}

function EstruturaPastas({ filiais, documentos }) {
  if (!filiais || !documentos) return <Skeleton className="h-40" />

  const contagem = contarPorPasta(documentos)
  const siglas = [...new Set([...filiais.filter((f) => f.ativa).map((f) => f.sigla), ...documentos.map((d) => d.filial)])].sort()
  const contador = (n) => (
    <span className="ml-auto pl-4 text-xs tabular-nums text-fg-muted">
      {formatarNumero(n)} {n === 1 ? 'documento' : 'documentos'}
    </span>
  )

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-line p-3 font-mono text-[13px]">
        <p className="flex items-center gap-2 font-semibold text-fg">
          <FolderOpen className="size-4 text-primary" aria-hidden="true" />
          /DOCUMENTOS/
        </p>
        <ul className="ml-2 mt-1 border-l border-line pl-3">
          {DEPARTAMENTOS.map((departamento) => {
            const porFilial = contagem[departamento.sigla] ?? {}
            const total = Object.values(porFilial).reduce((soma, n) => soma + n, 0)
            return (
              <li key={departamento.sigla}>
                <details className="group" open={departamento.sigla === 'ADM'}>
                  <summary className="flex cursor-pointer list-none items-center gap-2 rounded px-1 py-1 text-fg hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
                    <ChevronRight className="size-3.5 text-fg-subtle transition-transform group-open:rotate-90" aria-hidden="true" />
                    <Folder className="size-4 shrink-0" style={{ color: departamento.cor }} aria-hidden="true" />
                    <span className="font-semibold">{departamento.sigla}/</span>
                    <span className="hidden font-sans text-xs text-fg-muted sm:inline">{departamento.nome}</span>
                    {contador(total)}
                  </summary>
                  <ul className="ml-3 border-l border-line pl-3">
                    {siglas.map((sigla) => (
                      <li key={sigla} className="flex items-center gap-2 px-1 py-0.5 text-fg-muted">
                        <Folder className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="text-fg">{sigla}/</span>
                        {contador(porFilial[sigla] ?? 0)}
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            )
          })}
        </ul>
      </div>
      <AvisoFixo>
        Estrutura prevista: /DOCUMENTOS/{'{ÁREA}'}/{'{FILIAL}'}/. As pastas serão criadas pelo backend ao mover os
        arquivos; aqui são contados os documentos já processados. Novas filiais entram automaticamente.
      </AvisoFixo>
    </div>
  )
}

function DepartamentosDisponiveis({ documentos }) {
  return (
    <div className="space-y-3">
      <ul className="grid gap-3 lg:grid-cols-3">
        {DEPARTAMENTOS.map((d) => {
          const total = documentos?.filter((doc) => doc.departamento === d.sigla).length
          return (
            <li key={d.sigla} className="relative overflow-hidden rounded-lg border border-line px-4 py-3.5">
              <span className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: d.cor }} aria-hidden="true" />
              <p className="flex items-baseline gap-2">
                <span className="font-mono text-sm font-semibold text-fg">{d.sigla}</span>
                <span className="text-[13px] font-medium text-fg">{d.nome}</span>
              </p>
              <p className="mt-1 text-xs leading-relaxed text-fg-muted">{d.descricao}</p>
              <p className="mt-2 text-xs text-fg-muted">
                {total === undefined ? '…' : `${formatarNumero(total)} documentos`} ·{' '}
                <span className="font-mono">/DOCUMENTOS/{d.sigla}/</span>
              </p>
            </li>
          )
        })}
      </ul>
      <AvisoFixo>Departamentos definidos pela política de classificação da empresa.</AvisoFixo>
    </div>
  )
}

/** Seção "Organização de documentos": nomenclatura, pastas e departamentos (somente consulta). */
export function OrganizacaoDocumentos({ filiais, documentos }) {
  return (
    <SecaoConfiguracao
      id="organizacao"
      icon={FolderTree}
      titulo="Organização de documentos"
      descricao="Regras que o sistema aplica ao classificar e renomear as notas fiscais."
    >
      <LinhaConfiguracao titulo="Padrão de nomenclatura" empilhar>
        <LayoutRenomeacao />
      </LinhaConfiguracao>
      <LinhaConfiguracao titulo="Estrutura de pastas prevista" empilhar>
        <EstruturaPastas filiais={filiais} documentos={documentos} />
      </LinhaConfiguracao>
      <LinhaConfiguracao titulo="Departamentos disponíveis" empilhar>
        <DepartamentosDisponiveis documentos={documentos} />
      </LinhaConfiguracao>
    </SecaoConfiguracao>
  )
}
