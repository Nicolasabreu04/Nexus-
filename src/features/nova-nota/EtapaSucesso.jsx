import { Check, CircleCheckBig, Copy, FilePlus2, FolderOpen, LayoutDashboard } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button.jsx'
import { Card } from '../../components/ui/Card.jsx'
import { useCopiar } from '../../hooks/useCopiar.js'
import { formatarDataHora } from '../../utils/formatters.js'

/** Etapa final — confirmação de que o documento foi registrado. */
export function EtapaSucesso({ documento, onNovaNota }) {
  const navigate = useNavigate()
  const { copiado, copiar } = useCopiar()

  return (
    <Card className="mx-auto max-w-2xl animate-fade-in px-6 py-10 text-center sm:px-10">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-success-soft text-success ring-8 ring-success-soft/50">
        <CircleCheckBig className="size-7" aria-hidden="true" />
      </span>

      <h2 className="mt-5 text-lg font-semibold text-fg">Documento classificado e organizado com sucesso.</h2>
      <p className="mt-1 text-[13px] text-fg-muted">
        Registrado em {formatarDataHora(documento.processadoEm)} por {documento.responsavel}. Os indicadores da
        Visão Geral já foram atualizados.
      </p>

      <div className="mt-6 rounded-lg border border-line bg-surface-muted p-4 text-left">
        <p className="text-xs font-medium text-fg-muted">Nome final</p>
        <div className="mt-1 flex items-center gap-3">
          <p className="min-w-0 flex-1 break-all font-mono text-[13px] font-semibold text-fg">{documento.nomeFinal}</p>
          <Button variant="ghost" size="icon" onClick={() => copiar(documento.nomeFinal)} aria-label="Copiar nomenclatura">
            {copiado ? <Check /> : <Copy />}
          </Button>
        </div>
        <p className="mt-2 flex items-center gap-2 font-mono text-xs text-fg-muted">
          <FolderOpen className="size-3.5 shrink-0" aria-hidden="true" />
          {documento.pastaDestino}
        </p>
      </div>

      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Button onClick={onNovaNota}>
          <FilePlus2 />
          Processar outra nota
        </Button>
        <Button variant="secondary" onClick={() => navigate('/')}>
          <LayoutDashboard />
          Ver visão geral
        </Button>
      </div>
    </Card>
  )
}
