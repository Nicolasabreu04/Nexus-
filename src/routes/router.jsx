import { createBrowserRouter } from 'react-router'
import { AppLayout } from '../components/layout/AppLayout.jsx'
import { SomenteAdministrador } from '../components/layout/SomenteAdministrador.jsx'
import EmConstrucao from '../pages/EmConstrucao.jsx'
import GuiaVisual from '../pages/GuiaVisual.jsx'
import EsqueciSenha from '../pages/EsqueciSenha.jsx'
import Login from '../pages/Login.jsx'
import RedefinirSenha from '../pages/RedefinirSenha.jsx'
import NotFound from '../pages/NotFound.jsx'
import RouteError from '../pages/RouteError.jsx'
import { NAV_GRUPOS } from './navigation.js'
import { PAGINAS } from './paginas.js'

const rotasDoMenu = NAV_GRUPOS.flatMap((grupo) =>
  grupo.itens.map((item) => {
    const Pagina = PAGINAS[item.to] ?? EmConstrucao
    const caminho = item.to === '/' ? { index: true } : { path: item.to.slice(1) }

    return {
      ...caminho,
      element: item.somenteAdministrador ? (
        <SomenteAdministrador>
          <Pagina />
        </SomenteAdministrador>
      ) : (
        <Pagina />
      ),
      handle: {
        titulo: item.titulo ?? item.label,
        descricao: item.descricao,
        secao: grupo.titulo,
        busca: item.busca,
        etapa: item.etapa,
      },
    }
  }),
)

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteError />,
    children: [...rotasDoMenu, { path: '*', element: <NotFound />, handle: { titulo: 'Página não encontrada' } }],
  },
  { path: '/login', element: <Login />, errorElement: <RouteError /> },
  { path: '/esqueci-senha', element: <EsqueciSenha />, errorElement: <RouteError /> },
  { path: '/redefinir-senha', element: <RedefinirSenha />, errorElement: <RouteError /> },
  {
    // Fora do menu: referência da identidade visual (Etapa 1), útil na apresentação do TCC.
    path: '/guia-visual',
    element: <GuiaVisual />,
    errorElement: <RouteError />,
  },
])
