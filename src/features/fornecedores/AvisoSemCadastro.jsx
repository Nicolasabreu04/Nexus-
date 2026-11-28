import { TriangleAlert } from 'lucide-react'
import { formatarNumero } from '../../utils/formatters.js'

/**
 * Fornecedores que aparecem em documentos já processados, mas não têm cadastro.
 * Cadastrá-los padroniza o nome e permite a identificação automática nas próximas notas.
 */
export function AvisoSemCadastro({ fornecedores, onCadastrar }) {
  if (!fornecedores?.length) return null

  return (
    <section
      aria-label="Fornecedores sem cadastro"
      className="mb-4 rounded-lg border border-warning/30 bg-warning-soft px-5 py-4"
    >
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning-fg" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-fg">
            {fornecedores.length === 1
              ? '1 fornecedor aparece em documentos, mas não está cadastrado'
              : `${fornecedores.length} fornecedores aparecem em documentos, mas não estão cadastrados`}
          </h2>
          <p className="mt-0.5 text-[13px] text-fg-muted">
            {onCadastrar
              ? 'Cadastre-os para padronizar o nome e permitir a identificação automática nas próximas notas.'
              : 'Peça ao administrador para cadastrá-los: isso padroniza o nome e permite a identificação automática.'}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {fornecedores.map((f) => (
              <li key={f.nomePadronizado}>
                <button
                  type="button"
                  disabled={!onCadastrar}
                  onClick={() => onCadastrar?.(f)}
                  className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-fg shadow-xs transition-colors enabled:hover:border-primary/40 enabled:hover:text-primary"
                >
                  <span className="font-mono">{f.nomePadronizado}</span>
                  <span className="text-fg-muted">
                    {formatarNumero(f.totalDocumentos)} {f.totalDocumentos === 1 ? 'doc.' : 'docs.'}
                  </span>
                  {onCadastrar && <span className="text-primary">Cadastrar</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
