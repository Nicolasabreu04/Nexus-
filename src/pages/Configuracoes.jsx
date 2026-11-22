import { PageHeader } from '../components/layout/PageHeader.jsx'
import { DadosAplicacao } from '../features/configuracoes/DadosAplicacao.jsx'
import { InformacoesSistema } from '../features/configuracoes/InformacoesSistema.jsx'
import { OrganizacaoDocumentos } from '../features/configuracoes/OrganizacaoDocumentos.jsx'
import { PreferenciasGerais } from '../features/configuracoes/PreferenciasGerais.jsx'
import { usePageMeta } from '../hooks/usePageMeta.js'
import { useServico } from '../hooks/useServico.js'
import { listarDocumentos } from '../services/documentosService.js'
import { listarFiliais } from '../services/filiaisService.js'

const SECOES = [
  { id: 'preferencias', rotulo: 'Preferências gerais' },
  { id: 'organizacao', rotulo: 'Organização de documentos' },
  { id: 'dados', rotulo: 'Dados da aplicação' },
  { id: 'sistema', rotulo: 'Informações do sistema' },
]

export default function Configuracoes() {
  const { titulo, descricao } = usePageMeta()
  const filiais = useServico(listarFiliais, { recarregarQuando: ['filiais', 'documentos'] })
  const documentos = useServico(listarDocumentos, { recarregarQuando: ['documentos'] })

  return (
    <>
      <PageHeader title={titulo} description={descricao} />

      <div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Seções das configurações" className="hidden lg:block">
          <ul className="sticky top-20 space-y-0.5">
            {SECOES.map((secao) => (
              <li key={secao.id}>
                <a
                  href={`#${secao.id}`}
                  className="block rounded-md px-3 py-1.5 text-[13px] font-medium text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg"
                >
                  {secao.rotulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 space-y-6">
          <PreferenciasGerais />
          <OrganizacaoDocumentos filiais={filiais.dados} documentos={documentos.dados} />
          <DadosAplicacao
            onDadosRestaurados={() => {
              filiais.recarregar()
              documentos.recarregar()
            }}
          />
          <InformacoesSistema />
        </div>
      </div>
    </>
  )
}
