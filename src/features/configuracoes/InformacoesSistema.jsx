import { Info } from 'lucide-react'
import pacote from '../../../package.json'
import { Badge } from '../../components/ui/Badge.jsx'
import { LinhaConfiguracao, SecaoConfiguracao } from './SecaoConfiguracao.jsx'

/** Tecnologias exibidas, com a versão lida do package.json (sempre atualizada). */
const TECNOLOGIAS = [
  { pacote: 'react', nome: 'React', uso: 'Interface' },
  { pacote: 'vite', nome: 'Vite', uso: 'Build e servidor de desenvolvimento' },
  { pacote: 'tailwindcss', nome: 'Tailwind CSS', uso: 'Estilos' },
  { pacote: 'react-router', nome: 'React Router', uso: 'Navegação' },
  { pacote: 'react-hook-form', nome: 'React Hook Form', uso: 'Formulários' },
  { pacote: 'zod', nome: 'Zod', uso: 'Validação' },
  { pacote: 'recharts', nome: 'Recharts', uso: 'Gráficos' },
  { pacote: 'pdfjs-dist', nome: 'pdf.js', uso: 'Leitura de PDF' },
  { pacote: 'react-dropzone', nome: 'React Dropzone', uso: 'Upload de arquivos' },
  { pacote: 'date-fns', nome: 'date-fns', uso: 'Datas' },
  { pacote: 'sonner', nome: 'Sonner', uso: 'Notificações' },
  { pacote: 'lucide-react', nome: 'Lucide', uso: 'Ícones' },
]

const versaoDe = (nome) => (pacote.dependencies[nome] ?? pacote.devDependencies[nome] ?? '').replace(/^[\^~]/, '')

/** Situação ilustrativa de cada parte da solução (frontend pronto, backend planejado). */
const COMPONENTES = [
  { nome: 'Interface web (frontend)', detalhe: 'React + Vite', tom: 'success', situacao: 'Operacional' },
  { nome: 'Leitura automática de XML e PDF', detalhe: 'Executada no navegador', tom: 'success', situacao: 'Operacional' },
  { nome: 'Armazenamento de dados', detalhe: 'localStorage do navegador', tom: 'warning', situacao: 'Demonstrativo' },
  { nome: 'API de integração', detalhe: 'Python + FastAPI', tom: 'neutral', situacao: 'Planejado' },
  { nome: 'Banco de dados', detalhe: 'SQLite, depois PostgreSQL', tom: 'neutral', situacao: 'Planejado' },
  { nome: 'Movimentação real dos arquivos', detalhe: 'Backend Python', tom: 'neutral', situacao: 'Planejado' },
  { nome: 'OCR de documentos digitalizados', detalhe: 'Backend Python', tom: 'neutral', situacao: 'Planejado' },
]

/** Seção "Informações do sistema": versão, tecnologias e status ilustrativo. */
export function InformacoesSistema() {
  return (
    <SecaoConfiguracao id="sistema" icon={Info} titulo="Informações do sistema">
      <LinhaConfiguracao titulo="Versão">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] sm:grid-cols-3">
          <div>
            <dt className="text-xs text-fg-muted">Versão</dt>
            <dd className="font-mono font-medium text-fg">v{pacote.version}</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">Ambiente</dt>
            <dd className="font-medium text-fg">{import.meta.env.DEV ? 'Desenvolvimento' : 'Produção'}</dd>
          </div>
          <div>
            <dt className="text-xs text-fg-muted">Fase</dt>
            <dd className="font-medium text-fg">Frontend com dados demonstrativos</dd>
          </div>
        </dl>
      </LinhaConfiguracao>

      <LinhaConfiguracao titulo="Tecnologias utilizadas" descricao="Versões lidas do package.json do projeto.">
        <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {TECNOLOGIAS.map((t) => (
            <li key={t.pacote} className="flex items-baseline justify-between gap-3 border-b border-dashed border-line pb-1.5 text-[13px]">
              <span>
                <span className="font-medium text-fg">{t.nome}</span> <span className="text-xs text-fg-muted">· {t.uso}</span>
              </span>
              <span className="shrink-0 font-mono text-xs text-fg-muted">{versaoDe(t.pacote)}</span>
            </li>
          ))}
        </ul>
      </LinhaConfiguracao>

      <LinhaConfiguracao
        titulo="Status da aplicação"
        descricao="Situação ilustrativa de cada parte da solução nesta fase do projeto."
      >
        <ul className="divide-y divide-line rounded-lg border border-line">
          {COMPONENTES.map((c) => (
            <li key={c.nome} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-fg">{c.nome}</p>
                <p className="text-xs text-fg-muted">{c.detalhe}</p>
              </div>
              <Badge tone={c.tom} dot>
                {c.situacao}
              </Badge>
            </li>
          ))}
        </ul>
      </LinhaConfiguracao>
    </SecaoConfiguracao>
  )
}
