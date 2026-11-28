import { Logo } from '../../components/brand/Logo.jsx'
import { usePreferencias } from '../../hooks/usePreferencias.js'

/** Moldura das telas sem login (entrar, esqueci a senha, redefinir senha). */
export function TelaConta({ titulo, descricao, rodape, children }) {
  const { preferencias } = usePreferencias()
  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-4 py-10">
      <title>{`${titulo} · ${preferencias.nomeSistema}`}</title>
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-xl border border-line bg-surface p-6 shadow-overlay sm:p-7">
          <h1 className="text-lg font-semibold text-fg">{titulo}</h1>
          {descricao && <p className="mt-1 text-[13px] text-fg-muted">{descricao}</p>}
          {children}
        </div>
        {rodape && <div className="mt-4 text-center text-xs text-fg-subtle">{rodape}</div>}
      </div>
    </main>
  )
}
