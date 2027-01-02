import { DeliveryMethod, Order, Product } from '../../models';
import {
  aEsperaDeEstafeta,
  classeEstado,
  contarEncomendas,
  contarPorFiltro,
  entregaCurta,
  filtrarEncomendas,
  filtroInicial,
  nomeCliente,
  numeroEncomenda,
  proximaAcao,
  resumoItens,
  textoEstado,
  textoVendidos,
  tresMaisVendidos,
} from './store-panel';

function metodo(nome: DeliveryMethod['nome']): DeliveryMethod {
  return { _id: 'm-' + nome, nome, custo: 4.99, ativo: true };
}

function encomenda(dados: Partial<Order> = {}): Order {
  return {
    _id: 'o1',
    cliente: { _id: 'c1', nome: 'Marta Silva', email: 'marta@example.com' },
    itens: [],
    total: 10,
    metodoEntrega: metodo('estafeta'),
    custoEntrega: 4.99,
    estado: 'pendente',
    createdAt: '2026-12-19T14:20:00.000Z',
    ...dados,
  };
}

describe('aEsperaDeEstafeta', () => {
  it('is true for a home delivery in preparation without a courier', () => {
    expect(aEsperaDeEstafeta(encomenda({ estado: 'em_preparacao' }))).toBe(true);
    expect(
      aEsperaDeEstafeta(
        encomenda({ estado: 'em_preparacao', metodoEntrega: metodo('transportadora') }),
      ),
    ).toBe(true);
  });

  it('is false for store pickup, a taken order or another status', () => {
    expect(
      aEsperaDeEstafeta(
        encomenda({ estado: 'em_preparacao', metodoEntrega: metodo('levantamento_loja') }),
      ),
    ).toBe(false);
    expect(aEsperaDeEstafeta(encomenda({ estado: 'em_preparacao', estafeta: 'e1' }))).toBe(false);
    expect(aEsperaDeEstafeta(encomenda({ estado: 'confirmada' }))).toBe(false);
  });
});

describe('contarEncomendas', () => {
  it('counts the orders to confirm, waiting for a courier and in delivery', () => {
    const contadores = contarEncomendas([
      encomenda({ estado: 'pendente' }),
      encomenda({ estado: 'pendente' }),
      encomenda({ estado: 'confirmada' }),
      encomenda({ estado: 'em_preparacao' }),
      encomenda({ estado: 'em_preparacao', metodoEntrega: metodo('levantamento_loja') }),
      encomenda({ estado: 'em_entrega', estafeta: 'e1' }),
      encomenda({ estado: 'entregue' }),
      encomenda({ estado: 'cancelada' }),
    ]);

    expect(contadores).toEqual({ porConfirmar: 2, aEsperaDeEstafeta: 1, emEntrega: 1 });
  });

  it('is all zeros without orders', () => {
    expect(contarEncomendas([])).toEqual({ porConfirmar: 0, aEsperaDeEstafeta: 0, emEntrega: 0 });
  });
});

describe('filtrarEncomendas and contarPorFiltro', () => {
  const lista = [
    encomenda({ _id: 'a', estado: 'pendente', createdAt: '2026-12-19T14:20:00.000Z' }),
    encomenda({ _id: 'b', estado: 'pendente', createdAt: '2026-12-19T15:02:00.000Z' }),
    encomenda({ _id: 'c', estado: 'confirmada' }),
    encomenda({ _id: 'd', estado: 'entregue' }),
  ];

  it('keeps only the orders of the chip, newest first', () => {
    expect(filtrarEncomendas(lista, 'pendente').map((e) => e._id)).toEqual(['b', 'a']);
    expect(filtrarEncomendas(lista, 'confirmada').map((e) => e._id)).toEqual(['c']);
    expect(filtrarEncomendas(lista, 'todas')).toHaveLength(4);
  });

  it('keeps a row that has just changed status in the current chip', () => {
    const manter = new Set(['c']);
    expect(filtrarEncomendas(lista, 'pendente', manter).map((e) => e._id)).toEqual(['b', 'a', 'c']);
  });

  it('counts the orders of each chip', () => {
    expect(contarPorFiltro(lista)).toEqual({
      pendente: 2,
      confirmada: 1,
      em_preparacao: 0,
      em_entrega: 0,
      todas: 4,
    });
  });

  it('opens on the orders to confirm, or on every order when there are none', () => {
    expect(filtroInicial(lista)).toBe('pendente');
    expect(filtroInicial([encomenda({ estado: 'entregue' })])).toBe('todas');
  });
});

describe('proximaAcao', () => {
  it('confirms a pending order and prepares a confirmed one', () => {
    expect(proximaAcao(encomenda({ estado: 'pendente' }))).toEqual({
      texto: 'Confirmar',
      estado: 'confirmada',
    });
    expect(proximaAcao(encomenda({ estado: 'confirmada' }))).toEqual({
      texto: 'Preparar',
      estado: 'em_preparacao',
    });
  });

  it('marks a store pickup in preparation as delivered', () => {
    expect(
      proximaAcao(
        encomenda({ estado: 'em_preparacao', metodoEntrega: metodo('levantamento_loja') }),
      ),
    ).toEqual({ texto: 'Marcar entregue', estado: 'entregue' });
  });

  it('has no action for home deliveries in preparation and closed orders', () => {
    expect(proximaAcao(encomenda({ estado: 'em_preparacao' }))).toBeNull();
    expect(proximaAcao(encomenda({ estado: 'em_entrega' }))).toBeNull();
    expect(proximaAcao(encomenda({ estado: 'entregue' }))).toBeNull();
    expect(proximaAcao(encomenda({ estado: 'cancelada' }))).toBeNull();
  });
});

describe('row texts', () => {
  const produto = (nome: string) => ({ _id: nome, nome }) as Product;

  it('shows the short order number in capitals', () => {
    expect(numeroEncomenda('6b39055c114e66ab35852b90')).toBe('#852B90');
  });

  it('summarises the items with their quantity', () => {
    const e = encomenda({
      itens: [
        { produto: produto('Portátil IdeaPad 5'), quantidade: 1, precoUnitario: 900 },
        { produto: produto('SSD NVMe 1 TB'), quantidade: 2, precoUnitario: 80 },
        { produto: null, quantidade: 1, precoUnitario: 10 },
      ],
    });
    expect(resumoItens(e)).toBe('Portátil IdeaPad 5, 2 × SSD NVMe 1 TB, Produto removido');
  });

  it('shows the customer name or that the customer was removed', () => {
    expect(nomeCliente(encomenda())).toBe('Marta Silva');
    expect(nomeCliente(encomenda({ cliente: 'c1' }))).toBe('Cliente removido');
  });

  it('shortens the delivery method', () => {
    expect(entregaCurta(metodo('levantamento_loja'))).toBe('Loja');
    expect(entregaCurta(metodo('estafeta'))).toBe('Estafeta');
    expect(entregaCurta(null)).toBe('—');
  });

  it('names and colours the status from the store point of view', () => {
    expect(textoEstado(encomenda({ estado: 'pendente' }))).toBe('Por confirmar');
    expect(textoEstado(encomenda({ estado: 'em_preparacao' }))).toBe('À espera de estafeta');
    expect(textoEstado(encomenda({ estado: 'confirmada' }))).toBe('Confirmada');
    expect(classeEstado(encomenda({ estado: 'pendente' }))).toBe('chip-espera');
    expect(classeEstado(encomenda({ estado: 'confirmada' }))).toBe('chip-ativo');
    expect(classeEstado(encomenda({ estado: 'cancelada' }))).toBe('chip-cancelada');
    expect(classeEstado(encomenda({ estado: 'entregue' }))).toBe('chip-neutro');
  });
});

describe('best sellers', () => {
  it('keeps the three products with the most units sold', () => {
    const lista = [
      { nome: 'Rato', totalVendido: 6 },
      { nome: 'SSD', totalVendido: 14 },
      { nome: 'Teclado', totalVendido: 2 },
      { nome: 'RAM', totalVendido: 9 },
    ];
    expect(tresMaisVendidos(lista).map((p) => p.nome)).toEqual(['SSD', 'RAM', 'Rato']);
  });

  it('writes the units sold', () => {
    expect(textoVendidos(14)).toBe('14 vendidos');
    expect(textoVendidos(1)).toBe('1 vendido');
  });
});
