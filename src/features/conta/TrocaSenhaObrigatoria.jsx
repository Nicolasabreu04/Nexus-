import { KeyRound } from 'lucide-react'
import { Button } from '../../components/ui/Button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/Card.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { FormularioTrocaSenha } from './FormularioTrocaSenha.jsx'

/** Primeiro acesso (ou senha redefinida pelo administrador): é preciso criar uma senha própria. */
export function TrocaSenhaObrigatoria() {
  const { usuario, sair } = useAuth()

  return (
    <div className="mx-auto max-w-md py-6">
      <Card>
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
              <KeyRound className="size-4" aria-hidden="true" />
            </span>
            <div>
              <CardTitle>Crie a sua senha</CardTitle>
              <CardDescription>
                Olá, {usuario.nome.split(' ')[0]}. A senha atual foi definida pelo administrador; troque-a para continuar.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormularioTrocaSenha id="troca-obrigatoria" />
          <div className="flex justify-between gap-2">
            <Button variant="ghost" onClick={sair}>
              Sair
            </Button>
            <Button type="submit" form="troca-obrigatoria">
              Salvar nova senha
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
