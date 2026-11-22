import { ArrowLeft, ArrowRight, Briefcase, CircleCheck, Cog, Cpu, Info } from 'lucide-react'
import { Controller } from 'react-hook-form'
import { FilePreview } from '../../components/forms/FilePreview.jsx'
import { FormSection } from '../../components/forms/FormSection.jsx'
import { NomenclaturaPreview } from '../../components/forms/NomenclaturaPreview.jsx'
import { OrigemBadge } from '../../components/forms/OrigemBadge.jsx'
import { OptionCards } from '../../components/forms/OptionCards.jsx'
import { Button } from '../../components/ui/Button.jsx'
import { DateInput } from '../../components/ui/DateInput.jsx'
import { Field } from '../../components/ui/Field.jsx'
import { Input } from '../../components/ui/Input.jsx'
import { SegmentedControl } from '../../components/ui/SegmentedControl.jsx'
import { Select } from '../../components/ui/Select.jsx'
import { DEPARTAMENTOS } from '../../models/departamentos.js'
import { FORMAS_PAGAMENTO, TIPOS_REFERENCIA } from '../../models/referencias.js'
import { brParaIso } from '../../utils/datas.js'
import { descreverVencimento } from '../../utils/formatters.js'
import { mascararCnpj, somenteDigitos } from '../../utils/masks.js'
import { ResumoLeitura } from './ResumoLeitura.jsx'

const ICONES_DEPARTAMENTO = { ADM: Briefcase, OPE: Cog, TI: Cpu }

const OPCOES_DEPARTAMENTO = DEPARTAMENTOS.map((d) => ({
  value: d.sigla,
  titulo: d.sigla,
  subtitulo: d.nome,
  descricao: d.descricao,
  icon: ICONES_DEPARTAMENTO[d.sigla],
  cor: d.cor,
}))

const OPCOES_REFERENCIA = TIPOS_REFERENCIA.map((t) => ({ value: t.sigla, label: `${t.sigla} — ${t.nome}` }))
const OPCOES_PAGAMENTO = FORMAS_PAGAMENTO.map((p) => ({ value: p.sigla, label: `${p.sigla} — ${p.nome}` }))

/** Campo de texto ligado ao formulário, com rótulo, erro e transformação opcional (máscara). */
function CampoTexto({ control, name, label, hint, required, acessorio, transform = (v) => v, ...props }) {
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

function CampoData({ control, name, label, hint, required, acessorio }) {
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
          <DateInput
            id={name}
            name={field.name}
            ref={field.ref}
            value={field.value}
            onChange={field.onChange}
            onBlur={field.onBlur}
            invalid={Boolean(fieldState.error)}
            aria-describedby={`${name}-msg`}
          />
        </Field>
      )}
    />
  )
}

/** Mensagem exibida abaixo do CNPJ conforme o resultado da identificação automática. */
function dicaIdentificacao(resultado, encontrado, naoEncontrado) {
  if (resultado === undefined) return null
  return resultado ? encontrado(resultado) : naoEncontrado
}

/** Etapa 2 — identificação, classificação e prévia da nomenclatura. */
export function EtapaDados({ nota }) {
  const { form, arquivo, filiais, fornecedores, identificacao, previa } = nota
  const { control, watch } = form
  const tipoReferencia = watch('tipoReferencia')
  const vencimentoIso = brParaIso(watch('vencimento'))
  const referencia = TIPOS_REFERENCIA.find((t) => t.sigla === tipoReferencia) ?? TIPOS_REFERENCIA[0]
  /** Selo "Lido do XML" / "Sugerido pelo histórico" do campo, se o valor for automático. */
  const marca = (campo) => <OrigemBadge origem={nota.origemCampos[campo]} formato={nota.leitura?.origem} />

  return (
    <form
      noValidate
      onSubmit={nota.irParaRevisao}
      className="grid animate-fade-in gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]"
    >
      <div className="min-w-0 space-y-4">
        <FilePreview arquivo={arquivo} compacto onRemover={nota.voltarParaUpload} rotuloRemover="Trocar arquivo" />
        <ResumoLeitura leitura={nota.leitura} divergencias={nota.divergencias} />

        <FormSection letra="A" titulo="Identificação da nota" descricao="Dados impressos no documento fiscal.">
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto
              control={control}
              name="cnpjEmitente"
              label="CNPJ do emitente (fornecedor)"
              placeholder="00.000.000/0000-00"
              autoComplete="off"
              transform={mascararCnpj}
              acessorio={marca('cnpjEmitente')}
              onBlurCapture={(event) => nota.identificarEmitente(event.target.value)}
              hint={dicaIdentificacao(
                identificacao.emitente,
                (f) => `Fornecedor identificado: ${f.nome}`,
                'CNPJ não cadastrado nos fornecedores — confira o nome abaixo.',
              )}
              required
            />
            <CampoTexto
              control={control}
              name="numeroNf"
              label="Número da nota fiscal"
              placeholder="Ex.: 123456"
              inputMode="numeric"
              maxLength={9}
              transform={somenteDigitos}
              acessorio={marca('numeroNf')}
              required
            />
            <CampoTexto
              control={control}
              name="fornecedor"
              label="Nome do fornecedor"
              placeholder="Ex.: Fraport"
              list="fornecedores-cadastrados"
              autoComplete="off"
              acessorio={marca('fornecedor')}
              hint={
                previa.nomePadronizado &&
                (previa.fornecedorCadastrado
                  ? `Fornecedor cadastrado · na nomenclatura: ${previa.nomePadronizado}`
                  : `Novo fornecedor · na nomenclatura: ${previa.nomePadronizado}`)
              }
              required
            />
            <datalist id="fornecedores-cadastrados">
              {fornecedores.dados?.filter((f) => f.ativo).map((f) => <option key={f.id} value={f.nome} />)}
            </datalist>
            <CampoData
              control={control}
              name="dataEmissao"
              label="Data de emissão"
              acessorio={marca('dataEmissao')}
              required
            />
          </div>
        </FormSection>

        <FormSection
          letra="B"
          titulo="Identificação da filial"
          descricao="Informe o CNPJ do destinatário para sugerir a filial automaticamente."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto
              control={control}
              name="cnpjDestinatario"
              label="CNPJ do destinatário"
              placeholder="00.000.000/0000-00"
              autoComplete="off"
              transform={mascararCnpj}
              acessorio={marca('cnpjDestinatario')}
              onBlurCapture={(event) => nota.identificarDestinatario(event.target.value)}
              hint={
                dicaIdentificacao(
                  identificacao.destinatario,
                  (f) => `Filial identificada: ${f.sigla} — ${f.nome}`,
                  'CNPJ não vinculado a uma filial — selecione manualmente.',
                ) ?? 'Opcional.'
              }
            />
            <Controller
              control={control}
              name="filial"
              render={({ field, fieldState }) => (
                <Field
                  label="Filial de destino"
                  htmlFor="filial"
                  error={fieldState.error?.message}
                  acessorio={marca('filial')}
                  required
                >
                  <Select
                    id="filial"
                    {...field}
                    invalid={Boolean(fieldState.error)}
                    aria-describedby="filial-msg"
                    disabled={!filiais.dados}
                    placeholder={filiais.dados ? 'Selecione a filial' : 'Carregando filiais…'}
                  >
                    {filiais.dados
                      ?.filter((f) => f.ativa)
                      .map((f) => (
                        <option key={f.id} value={f.sigla}>
                          {f.sigla} — {f.nome}
                        </option>
                      ))}
                  </Select>
                </Field>
              )}
            />
          </div>
        </FormSection>

        <FormSection
          letra="C"
          titulo="Classificação departamental"
          descricao="Área responsável pela despesa."
          acessorio={marca('departamento')}
        >
          <Controller
            control={control}
            name="departamento"
            render={({ field, fieldState }) => (
              <div className="space-y-2">
                <OptionCards
                  aria-label="Departamento"
                  name={field.name}
                  opcoes={OPCOES_DEPARTAMENTO}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  invalid={Boolean(fieldState.error)}
                />
                {fieldState.error && (
                  <p role="alert" className="text-xs text-danger-fg">
                    {fieldState.error.message}
                  </p>
                )}
              </div>
            )}
          />
        </FormSection>

        <div className="grid gap-4 xl:grid-cols-2">
          <FormSection letra="D" titulo="Referência financeira" descricao="Ordem de compra ou contrato vinculado.">
            <div className="space-y-4">
              <Controller
                control={control}
                name="tipoReferencia"
                render={({ field }) => (
                  <Field label="Tipo de referência" acessorio={marca('tipoReferencia')} required>
                    <SegmentedControl
                      aria-label="Tipo de referência"
                      options={OPCOES_REFERENCIA}
                      value={field.value}
                      onChange={field.onChange}
                      className="flex w-full"
                    />
                  </Field>
                )}
              />
              <CampoTexto
                control={control}
                name="numeroReferencia"
                label={referencia.rotuloNumero}
                placeholder={`Ex.: ${referencia.exemplo}`}
                inputMode="numeric"
                maxLength={12}
                transform={somenteDigitos}
                acessorio={marca('numeroReferencia')}
                required
              />
            </div>
          </FormSection>

          <div className="space-y-4">
            <FormSection letra="E" titulo="Forma de pagamento" acessorio={marca('pagamento')}>
              <Controller
                control={control}
                name="pagamento"
                render={({ field, fieldState }) => (
                  <div className="space-y-2">
                    <SegmentedControl
                      aria-label="Forma de pagamento"
                      options={OPCOES_PAGAMENTO}
                      value={field.value}
                      onChange={(valor) => {
                        field.onChange(valor)
                        field.onBlur()
                      }}
                      className="flex w-full"
                    />
                    {fieldState.error && (
                      <p role="alert" className="text-xs text-danger-fg">
                        {fieldState.error.message}
                      </p>
                    )}
                  </div>
                )}
              />
            </FormSection>

            <FormSection letra="F" titulo="Vencimento" acessorio={marca('vencimento')}>
              <CampoData
                control={control}
                name="vencimento"
                label="Data de vencimento"
                hint={vencimentoIso ? descreverVencimento(vencimentoIso) : null}
                required
              />
            </FormSection>
          </div>
        </div>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        <NomenclaturaPreview {...previa} />

        <Button type="submit" className="w-full" disabled={!previa.valido}>
          Revisar informações
          <ArrowRight />
        </Button>
        <p className="flex items-start gap-1.5 text-xs text-fg-muted">
          {previa.valido ? (
            <>
              <CircleCheck className="mt-px size-3.5 shrink-0 text-success" aria-hidden="true" />
              Tudo certo. Revise os dados antes de confirmar.
            </>
          ) : (
            <>
              <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              Preencha todos os campos obrigatórios (*) para continuar.
            </>
          )}
        </p>
        <Button variant="ghost" className="w-full" onClick={nota.voltarParaUpload}>
          <ArrowLeft />
          Voltar para o documento
        </Button>
      </aside>
    </form>
  )
}
