// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NomenclaturaPreview } from '../../src/components/forms/NomenclaturaPreview.jsx'
import { Paginacao } from '../../src/components/tables/Paginacao.jsx'
import { montarSegmentosNomenclatura } from '../../src/utils/nomenclatura.js'

afterEach(cleanup)

describe('<NomenclaturaPreview />', () => {
  it('mostra as partes pendentes e o selo "Incompleto"', () => {
    const segmentos = montarSegmentosNomenclatura({ filial: 'SSA', numeroNf: '123456' })
    render(<NomenclaturaPreview segmentos={segmentos} extensao="pdf" pastaDestino="/DOCUMENTOS/—/SSA/" nomeFinal={null} valido={false} />)

    expect(screen.getByText('Incompleto')).toBeTruthy()
    expect(screen.getByText('2', { selector: 'span' }).parentElement.textContent).toMatch(/2 de 7 partes/)
    expect(screen.getByRole('button', { name: /copiar/i }).disabled).toBe(true)
  })

  it('mostra o nome completo e o selo "Válido" quando tudo está preenchido', () => {
    const dados = {
      filial: 'SSA',
      numeroNf: '123456',
      fornecedor: 'FRAPORT',
      departamento: 'OPE',
      tipoReferencia: 'OC',
      numeroReferencia: '987654',
      pagamento: 'BB',
      vencimento: '2026-11-30',
    }
    const nome = 'SSA-NF123456-FRAPORT-OPE-OC987654-BB-30.11.2026.pdf'
    render(
      <NomenclaturaPreview
        segmentos={montarSegmentosNomenclatura(dados)}
        extensao="pdf"
        pastaDestino="/DOCUMENTOS/OPE/SSA/"
        nomeFinal={nome}
        valido
      />,
    )

    expect(screen.getByText('Válido')).toBeTruthy()
    expect(screen.getByLabelText(nome)).toBeTruthy()
    expect(screen.getByText('/DOCUMENTOS/OPE/SSA/')).toBeTruthy()
  })
})

describe('<Paginacao />', () => {
  const props = { total: 253, porPagina: 10, onPorPagina: vi.fn(), rotuloItens: 'documentos' }

  it('resume o intervalo exibido e marca a página atual', () => {
    render(<Paginacao {...props} pagina={4} totalPaginas={26} inicio={30} quantidade={10} onPagina={vi.fn()} />)
    expect(screen.getByText(/Mostrando/).textContent).toMatch(/31–40 de 253 documentos/)
    expect(screen.getByRole('button', { name: 'Página 4' }).getAttribute('aria-current')).toBe('page')
    // Primeira, última e vizinhas da atual; o restante vira reticências.
    expect(screen.queryByRole('button', { name: 'Página 10' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Página 26' })).toBeTruthy()
  })

  it('navega e desativa "anterior" na primeira página', () => {
    const onPagina = vi.fn()
    render(<Paginacao {...props} pagina={1} totalPaginas={26} inicio={0} quantidade={10} onPagina={onPagina} />)
    expect(screen.getByRole('button', { name: 'Página anterior' }).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Próxima página' }))
    expect(onPagina).toHaveBeenCalledWith(2)
  })
})
