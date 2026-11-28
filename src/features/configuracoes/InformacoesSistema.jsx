import { Info } from 'lucide-react'
import pacote from '../../../package.json'
import { Badge } from '../../components/ui/Badge.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { useServico } from '../../hooks/useServico.js'
import { obterSaude } from '../../services/remoto/index.js'
import { LinhaConfiguracao, SecaoConfiguracao } from './SecaoConfiguracao.jsx'

const semServidor = () => Promise.resolve(null)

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

/** Tecnologias do servidor (versões fixas em backend/requirements.txt). */
const TECNOLOGIAS_SERVIDOR = [
  { nome: 'Python', uso: 'Linguagem do servidor' },
  { nome: 'FastAPI', uso: 'API e documentação /docs' },
  { nome: 'SQLAlchemy + Alembic', uso: 'Banco de dados e migrações' },
  { nome: 'SQLite / PostgreSQL', uso: 'Banco (desenvolvimento / produção)' },
  { nome: 'pypdf + defusedxml', uso: 'Leitura de PDF e XML no servidor' },
]

/** Situação de cada parte da solução, conforme o modo em uso e a resposta da API. */
function componentes(modoServidor, saude) {
  const api = !modoServidor
    ? { tom: 'neutral', situacao: 'Não usada' }
    : saude?.status === 'ok'
      ? { tom: 'success', situacao: 'Operacional' }
      : saude === undefined
        ? { tom: 'neutral', situacao: 'Verificando…' }
        : { tom: 'danger', situacao: 'Indisponível' }
  return [
    { nome: 'Interface web', detalhe: 'React + Vite', tom: 'success', situacao: 'Operacional' },
    { nome: 'Leitura automática de XML e PDF', detalhe: 'No navegador (a API também lê)', tom: 'success', situacao: 'Operacional' },
    {
      nome: 'API',
      detalhe: modoServidor ? `Python + FastAPI${saude?.versao ? ` · v${saude.versao}` : ''}` : 'Modo offline: não é usada',
      ...api,
    },
    {
      nome: 'Banco de dados',
      detalhe: modoServidor ? 'SQLite (PostgreSQL em produção)' : 'localStorage deste navegador',
      ...(modoServidor
        ? saude?.banco === 'ok'
          ? { tom: 'success', situacao: 'Operacional' }
          : { tom: saude === undefined ? 'neutral' : 'danger', situacao: saude === undefined ? 'Verificando…' : 'Indisponível' }
        : { tom: 'warning', situacao: 'Demonstrativo' }),
    },
    {
      nome: 'Arquivos renomeados e ZIP',
      detalhe: modoServidor ? 'Guardados no servidor em DOCUMENTOS/ÁREA/FILIAL' : 'ZIP montado no navegador',
      tom: 'success',
      situacao: 'Operacional',
    },
    {
      nome: 'Login e perfis',
      detalhe: modoServidor ? 'Administrador e administrativo' : 'Desativado no modo offline',
      tom: modoServidor ? 'success' : 'neutral',
      situacao: modoServidor ? 'Operacional' : 'Não usado',
    },
    {
      nome: 'OCR de PDFs digitalizados',
      detalhe: modoServidor ? 'Tesseract no servidor (npm run api:ocr)' : 'Só no modo servidor',
      ...(!modoServidor
        ? { tom: 'neutral', situacao: 'Não usado' }
        : saude?.ocr
          ? { tom: 'success', situacao: 'Operacional' }
          : { tom: saude === undefined ? 'neutral' : 'warning', situacao: saude === undefined ? 'Verificando…' : 'Não instalado' }),
    },
  ]
}

const carregarSaude = () => obterSaude().catch(() => null)

/** Seção "Informações do sistema": versão, modo de dados, tecnologias e situação de cada parte. */
export function InformacoesSistema() {
  const { modoServidor } = useAuth()
  const saude = useServico(modoServidor ? carregarSaude : semServidor)
  const lista = componentes(modoServidor, saude.carregando ? undefined : saude.dados)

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
            <dt className="text-xs text-fg-muted">Modo</dt>
            <dd className="font-medium text-fg">{modoServidor ? 'Servidor (API)' : 'Offline (demonstração)'}</dd>
          </div>
        </dl>
      </LinhaConfiguracao>

      <LinhaConfiguracao titulo="Tecnologias da interface" descricao="Versões lidas do package.json do projeto.">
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

      <LinhaConfiguracao titulo="Tecnologias do servidor" descricao="Versões fixas em backend/requirements.txt.">
        <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {TECNOLOGIAS_SERVIDOR.map((t) => (
            <li key={t.nome} className="border-b border-dashed border-line pb-1.5 text-[13px]">
              <span className="font-medium text-fg">{t.nome}</span> <span className="text-xs text-fg-muted">· {t.uso}</span>
            </li>
          ))}
        </ul>
      </LinhaConfiguracao>

      <LinhaConfiguracao
        titulo="Situação da aplicação"
        descricao={
          modoServidor
            ? 'API e banco consultados agora (GET /api/saude).'
            : 'Modo offline: para usar API, banco e login, rode com o servidor (npm run dev:api).'
        }
      >
        <ul className="divide-y divide-line rounded-lg border border-line">
          {lista.map((c) => (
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
