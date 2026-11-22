import { Controller } from 'react-hook-form'
import { Field } from '../ui/Field.jsx'
import { Input } from '../ui/Input.jsx'

/**
 * Campo de texto ligado ao react-hook-form, com rótulo, dica/erro e transformação
 * opcional do valor digitado (máscara). Demais props vão para o <Input>.
 *
 * @param {(valor: string) => string} transform  Ex.: mascararCnpj, somenteDigitos.
 * @param {import('react').ReactNode} acessorio  Exibido à direita do rótulo.
 */
export function CampoTexto({ control, name, label, hint, required, acessorio, transform = (v) => v, ...props }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field
          label={label}
          htmlFor={name}
          hint={hint}
          error={fieldState.error?.message}
          required={required}
          acessorio={acessorio}
        >
          <Input
            id={name}
            name={field.name}
            ref={field.ref}
            value={field.value}
            onChange={(event) => field.onChange(transform(event.target.value))}
            onBlur={field.onBlur}
            invalid={Boolean(fieldState.error)}
            aria-describedby={`${name}-msg`}
            {...props}
          />
        </Field>
      )}
    />
  )
}
