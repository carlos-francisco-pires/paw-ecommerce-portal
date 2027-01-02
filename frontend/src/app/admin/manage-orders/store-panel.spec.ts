import { DeliveryMethod, Order } from '../../models';
import { aEsperaDeEstafeta, contarEncomendas } from './store-panel';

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
