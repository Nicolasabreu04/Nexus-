import { useState } from 'react'
import { Database, Download, RotateCcw } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import { Button } from '../../components/ui/Button.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { Skeleton } from '../../components/ui/Skeleton.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useServico } from '../../hooks/useServico.js'
import { exportarDados, obterEstatisticasDados, restaurarDadosDemonstrativos } from '../../services/sistemaService.js'
import { baixarJson } from '../../utils/download.js'
import { formatarNumero, formatarTamanho } from '../../utils/formatters.js'
import { LinhaConfiguracao, SecaoConfiguracao } from './SecaoConfiguracao.jsx'

const TOTAIS = [
  { chave: 'documentos', rotulo: 'Documentos' },
  { chave: 'eventos', rotulo: 'Eventos no histórico' },
  { chave: 'filiais', rotulo: 'Filiais' },
  { chave: 'fornecedores', rotulo: 'Fornecedores' },
]

/** Seção "Dados da aplicação": totais, backup em JSON e restauração dos dados demonstrativos. */
export function DadosAplicacao({ onDadosRestaurados }) {
  const estatisticas = useServico(obterEstatisticasDados, { recarregarQuando: ['documentos', 'historico', 'filiais', 'fornecedores'] })
  const [exportando, setExportando] = useState(false)
  const [confirmando, setConfirmando] = useState(false)
  const [restaurando, setRestaurando] = useState(false)
  const { modoServidor } = useAuth()

  async function exportar() {
    setExportando(true)
    try {
      baixarJson(`nexus-nf-backup-${format(new Date(), 'yyyy-MM-dd')}.json`, await exportarDados())
      toast.success('Backup gerado', { description: 'O arquivo JSON foi baixado para o seu computador.' })
    } finally {
      setExportando(false)
    }
  }

  async function restaurar() {
    setRestaurando(true)
    try {
      await restaurarDadosDemonstrativos()
      setConfirmando(false)
      estatisticas.recarregar()
      onDadosRestaurados()
      toast.success('Dados demonstrativos restaurados', { description: 'Documentos, histórico e cadastros voltaram ao estado inicial.' })
    } finally {
      setRestaurando(false)
    }
  }

  return (
    <SecaoConfiguracao
      id="dados"
      icon={Database}
      titulo="Dados da aplicação"
      descricao={
        modoServidor
          ? 'Os dados ficam no banco de dados do servidor, compartilhados por todos os usuários.'
          : 'Modo offline: os dados ficam neste navegador, com dados de demonstração.'
      }
    >
      <LinhaConfiguracao
        titulo="Dados armazenados"
        descricao={modoServidor ? 'Registros no banco de dados do servidor.' : 'Registros gravados neste navegador.'}
      >
        {estatisticas.dados ? (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {TOTAIS.map(({ chave, rotulo }) => (
              <div key={chave} className="rounded-lg bg-surface-muted px-3 py-2.5">
                <dt className="text-xs text-fg-muted">{rotulo}</dt>
                <dd className="text-base font-semibold tabular-nums text-fg">{formatarNumero(estatisticas.dados[chave])}</dd>
              </div>
            ))}
            {estatisticas.dados.bytes !== null && (
              <div className="rounded-lg bg-surface-muted px-3 py-2.5">
                <dt className="text-xs text-fg-muted">Espaço utilizado</dt>
                <dd className="text-base font-semibold tabular-nums text-fg">{formatarTamanho(estatisticas.dados.bytes)}</dd>
              </div>
            )}
          </dl>
        ) : (
          <Skeleton className="h-14" />
        )}
      </LinhaConfiguracao>

      <LinhaConfiguracao titulo="Backup" descricao="Baixa uma cópia de todos os dados em formato JSON.">
        <Button variant="secondary" onClick={exportar} loading={exportando}>
          {!exportando && <Download />}
          Exportar dados
        </Button>
      </LinhaConfiguracao>

      {!modoServidor && (
        <LinhaConfiguracao
          titulo="Restaurar dados demonstrativos"
          descricao="Apaga as notas processadas e os cadastros feitos e recria os dados de exemplo. Útil antes de uma apresentação."
        >
          <Button variant="danger" onClick={() => setConfirmando(true)}>
            <RotateCcw />
            Restaurar dados demonstrativos
          </Button>
        </LinhaConfiguracao>
      )}

      <Modal
        open={confirmando}
        onClose={() => !restaurando && setConfirmando(false)}
        size="sm"
        title="Restaurar dados demonstrativos?"
        description="Todas as notas processadas, o histórico e os cadastros de filiais e fornecedores feitos por você serão apagados, e o layout de renomeação volta ao padrão. Suas preferências e o tema são mantidos. Se quiser guardar os dados atuais, exporte um backup antes."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmando(false)} disabled={restaurando}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={restaurar} loading={restaurando}>
              Apagar e restaurar
            </Button>
          </>
        }
      />
    </SecaoConfiguracao>
  )
}
