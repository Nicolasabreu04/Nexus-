import { useCallback } from 'react'
import { Pencil } from 'lucide-react'
import { StatusCadastroBadge } from '../../components/cadastros/StatusCadastroBadge.jsx'
import { UsoDocumentos } from '../../components/cadastros/UsoDocumentos.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { useServico } from '../../hooks/useServico.js'
import { obterUsoFornecedor } from '../../services/fornecedoresService.js'
import { mascararCnpj } from '../../utils/masks.js'

function Item({ rotulo, children, mono = false }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-fg-muted">{rotulo}</dt>
      <dd className={mono ? 'mt-0.5 font-mono text-[13px] font-medium text-fg' : 'mt-0.5 text-[13px] font-medium text-fg'}>
        {children}
      </dd>
    </div>
  )
}

function Conteudo({ fornecedor }) {
  const carregar = useCallback(() => obterUsoFornecedor(fornecedor.nomePadronizado), [fornecedor.nomePadronizado])
  const { dados: uso } = useServico(carregar)

  return (
    <div className="space-y-5 pb-1">
      <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
        <Item rotulo="Nome padronizado" mono>
          {fornecedor.nomePadronizado}
        </Item>
        <Item rotulo="Situação">
          <StatusCadastroBadge ativo={fornecedor.ativo} />
        </Item>
        <Item rotulo="CNPJ" mono>
          {fornecedor.cnpj ? (
            mascararCnpj(fornecedor.cnpj)
          ) : (
            <span className="font-sans font-normal text-fg-subtle">Não cadastrado</span>
          )}
        </Item>
        <Item rotulo="Contrato" mono>
          {fornecedor.numeroContrato ? (
            `CTT${fornecedor.numeroContrato}`
          ) : (
            <span className="font-sans font-normal text-fg-subtle">Sem contrato — referência digitada na conferência</span>
          )}
        </Item>
        <Item rotulo="Identificação automática">
          {fornecedor.cnpj ? 'Pelo CNPJ do emitente e pelo nome' : 'Somente pelo nome (cadastre o CNPJ)'}
        </Item>
      </dl>
      <section aria-labelledby="uso-fornecedor">
        <h3 id="uso-fornecedor" className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
          Documentos deste fornecedor
        </h3>
        <UsoDocumentos uso={uso} linkDocumentos={`/documentos?fornecedor=${fornecedor.nomePadronizado}`} />
      </section>
    </div>
  )
}

/** "Consultar informações" de um fornecedor. */
export function DetalhesFornecedor({ fornecedor, onFechar, onEditar }) {
  return (
    <Modal
      open={Boolean(fornecedor)}
      onClose={onFechar}
      size="lg"
      title={fornecedor ? fornecedor.nome : ''}
      description={fornecedor ? `Fornecedor ${fornecedor.nomePadronizado}` : ''}
      footer={
        fornecedor && (
          <>
            {onEditar && (
              <Button variant="secondary" onClick={() => onEditar(fornecedor)}>
                <Pencil />
                Editar
              </Button>
            )}
            <Button onClick={onFechar}>Fechar</Button>
          </>
        )
      }
    >
      {fornecedor && <Conteudo fornecedor={fornecedor} />}
    </Modal>
  )
}
