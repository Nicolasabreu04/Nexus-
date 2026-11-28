import { useCallback } from 'react'
import { Pencil } from 'lucide-react'
import { StatusCadastroBadge } from '../../components/cadastros/StatusCadastroBadge.jsx'
import { UsoDocumentos } from '../../components/cadastros/UsoDocumentos.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { useServico } from '../../hooks/useServico.js'
import { UFS } from '../../models/ufs.js'
import { obterUsoFilial } from '../../services/filiaisService.js'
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

function Conteudo({ filial }) {
  const carregar = useCallback(() => obterUsoFilial(filial.sigla), [filial.sigla])
  const { dados: uso } = useServico(carregar)
  const estado = UFS.find((uf) => uf.sigla === filial.uf)

  return (
    <div className="space-y-5 pb-1">
      <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
        <Item rotulo="Sigla" mono>
          {filial.sigla}
        </Item>
        <Item rotulo="Situação">
          <StatusCadastroBadge ativo={filial.ativa} feminino />
        </Item>
        <Item rotulo="CNPJ" mono>
          {filial.cnpj ? mascararCnpj(filial.cnpj) : <span className="font-sans font-normal text-fg-subtle">Não cadastrado</span>}
        </Item>
        <Item rotulo="Localidade">
          {filial.cidade} — {estado?.nome ?? filial.uf}
        </Item>
      </dl>
      <section aria-labelledby="uso-filial">
        <h3 id="uso-filial" className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
          Documentos desta filial
        </h3>
        <UsoDocumentos uso={uso} linkDocumentos={`/documentos?filial=${filial.sigla}`} />
      </section>
    </div>
  )
}

/** "Consultar informações" de uma filial. */
export function DetalhesFilial({ filial, onFechar, onEditar }) {
  return (
    <Modal
      open={Boolean(filial)}
      onClose={onFechar}
      size="lg"
      title={filial ? filial.nome : ''}
      description={filial ? `Filial ${filial.sigla} · ${filial.cidade}/${filial.uf}` : ''}
      footer={
        filial && (
          <>
            {onEditar && (
              <Button variant="secondary" onClick={() => onEditar(filial)}>
                <Pencil />
                Editar
              </Button>
            )}
            <Button onClick={onFechar}>Fechar</Button>
          </>
        )
      }
    >
      {filial && <Conteudo filial={filial} />}
    </Modal>
  )
}
