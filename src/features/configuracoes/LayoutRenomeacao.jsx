import { useState } from 'react'
import { History, PencilRuler } from 'lucide-react'
import { Badge } from '../../components/ui/Badge.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { Skeleton } from '../../components/ui/Skeleton.jsx'
import { useServico } from '../../hooks/useServico.js'
import { EXEMPLO_NOMENCLATURA, SEGMENTOS_NOMENCLATURA } from '../../models/nomenclatura.js'
import { obterModeloNomenclatura } from '../../services/nomenclaturaService.js'
import { formatarDataHora } from '../../utils/formatters.js'
import { descreverLayout, gerarNomenclatura, montarSegmentosNomenclatura } from '../../utils/nomenclatura.js'
import { EditorLayoutRenomeacao } from './EditorLayoutRenomeacao.jsx'

/** Padrão de nomenclatura vigente, com o botão para ajustar o layout. */
export function LayoutRenomeacao() {
  const modelo = useServico(obterModeloNomenclatura, { recarregarQuando: ['nomenclatura', 'documentos'] })
  const [editando, setEditando] = useState(false)
  const { administrador } = useAuth()

  if (!modelo.dados) return <Skeleton className="h-48" />

  const layout = modelo.dados
  const segmentos = montarSegmentosNomenclatura(EXEMPLO_NOMENCLATURA, layout)
  const personalizado = layout.versao > 1

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg bg-surface-muted px-3.5 py-3">
        <div className="min-w-0">
          <p className="break-all font-mono text-[13px] font-semibold text-fg">{descreverLayout(layout)}</p>
          <p className="mt-1 break-all font-mono text-xs text-fg-muted">
            Ex.: {gerarNomenclatura({ ...EXEMPLO_NOMENCLATURA, extensao: 'pdf' }, layout)}
          </p>
        </div>
        {administrador ? (
          <Button variant="secondary" size="sm" onClick={() => setEditando(true)}>
            <PencilRuler />
            Ajustar layout
          </Button>
        ) : (
          <p className="max-w-56 text-xs text-fg-muted">Somente o administrador pode ajustar o layout.</p>
        )}
      </div>

      <p className="flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        <History className="size-3.5" aria-hidden="true" />
        <Badge tone={personalizado ? 'info' : 'neutral'}>Versão {layout.versao}</Badge>
        {personalizado
          ? `Alterado em ${formatarDataHora(layout.atualizadoEm)} por ${layout.atualizadoPor}.`
          : 'Padrão original do projeto.'}
      </p>

      <div className="relative overflow-x-auto rounded-lg border border-line" tabIndex={0} role="region" aria-label="Partes do nome do arquivo">
        <table className="w-full min-w-[520px] text-[13px]">
          <thead>
            <tr className="border-b border-line bg-surface-muted/50 text-left text-xs text-fg-muted">
              <th scope="col" className="w-10 px-3.5 py-2 font-medium">#</th>
              <th scope="col" className="px-3.5 py-2 font-medium">Parte</th>
              <th scope="col" className="px-3.5 py-2 font-medium">Exemplo</th>
              <th scope="col" className="px-3.5 py-2 font-medium">Origem do valor</th>
            </tr>
          </thead>
          <tbody>
            {segmentos.map((s, i) => (
              <tr key={s.chave} className="border-b border-line last:border-0">
                <td className="px-3.5 py-2 text-xs tabular-nums text-fg-subtle">{i + 1}</td>
                <td className="whitespace-nowrap px-3.5 py-2 font-medium text-fg">{s.rotulo}</td>
                <td className="whitespace-nowrap px-3.5 py-2 font-mono text-xs text-primary">{s.valor}</td>
                <td className="px-3.5 py-2 text-fg-muted">{SEGMENTOS_NOMENCLATURA[s.chave].origem}</td>
              </tr>
            ))}
            <tr>
              <td className="px-3.5 py-2" />
              <td className="px-3.5 py-2 font-medium text-fg">Extensão</td>
              <td className="px-3.5 py-2 font-mono text-xs text-primary">.pdf</td>
              <td className="px-3.5 py-2 text-fg-muted">Extensão do arquivo original (PDF ou XML)</td>
            </tr>
          </tbody>
        </table>
      </div>

      <EditorLayoutRenomeacao
        aberto={editando}
        modeloAtual={layout}
        onFechar={() => setEditando(false)}
        onSalvo={() => {
          setEditando(false)
          modelo.recarregar()
        }}
      />
    </div>
  )
}
