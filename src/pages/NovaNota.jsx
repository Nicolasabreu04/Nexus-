import { PageHeader } from '../components/layout/PageHeader.jsx'
import { Button } from '../components/ui/Button.jsx'
import { Modal } from '../components/ui/Modal.jsx'
import { EtapaDados } from '../features/nova-nota/EtapaDados.jsx'
import { EtapaRevisao } from '../features/nova-nota/EtapaRevisao.jsx'
import { EtapaSucesso } from '../features/nova-nota/EtapaSucesso.jsx'
import { EtapaUpload } from '../features/nova-nota/EtapaUpload.jsx'
import { Stepper } from '../features/nova-nota/Stepper.jsx'
import { useNovaNota } from '../features/nova-nota/useNovaNota.js'
import { usePageMeta } from '../hooks/usePageMeta.js'

export default function NovaNota() {
  const { titulo, descricao } = usePageMeta()
  const nota = useNovaNota()
  const { bloqueioNavegacao } = nota

  return (
    <>
      <PageHeader title={titulo} description={descricao} />

      <div className="mb-6 rounded-lg border border-line bg-surface px-5 py-4">
        <Stepper etapaAtual={nota.etapa} />
      </div>

      {nota.etapa === 'upload' && (
        <EtapaUpload
          arquivo={nota.arquivo}
          lendo={nota.lendo}
          onSelecionar={nota.selecionarArquivo}
          onRemover={nota.removerArquivo}
          onContinuar={nota.irParaDados}
        />
      )}
      {nota.etapa === 'dados' && <EtapaDados nota={nota} />}
      {nota.etapa === 'revisao' && <EtapaRevisao nota={nota} />}
      {nota.etapa === 'sucesso' && <EtapaSucesso documento={nota.documentoRegistrado} onNovaNota={nota.reiniciar} />}

      <Modal
        open={bloqueioNavegacao.state === 'blocked'}
        onClose={() => bloqueioNavegacao.reset?.()}
        size="sm"
        title="Descartar nota em andamento?"
        description="Os dados preenchidos e o arquivo selecionado serão perdidos se você sair desta página."
        footer={
          <>
            <Button variant="secondary" onClick={() => bloqueioNavegacao.reset?.()}>
              Continuar editando
            </Button>
            <Button variant="danger" onClick={() => bloqueioNavegacao.proceed?.()}>
              Descartar e sair
            </Button>
          </>
        }
      />
    </>
  )
}
