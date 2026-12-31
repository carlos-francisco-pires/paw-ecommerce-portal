import { DeliveryMethod } from '../models';
import { ItemCarrinho } from './cart';
import {
  descricaoOpcoes,
  entregaAoDomicilio,
  numeroCurto,
  opcoesEntrega,
  proximosPassos,
  resumoCheckout,
} from './checkout-steps';

function linha(dados: Partial<ItemCarrinho> = {}): ItemCarrinho {
  return {
    chave: 'p1|',
    produtoId: 'p1',
    nome: 'Rato sem fios',
    preco: 10,
    quantidade: 1,
    configuracaoEscolhida: [],
    ...dados,
  };
}

function metodo(dados: Partial<DeliveryMethod> = {}): DeliveryMethod {
  return { _id: 'm1', nome: 'estafeta', custo: 4.99, ativo: true, ...dados };
}

describe('resumoCheckout', () => {
  it('counts units, adds the lines and leaves the delivery open before it is chosen', () => {
    const resumo = resumoCheckout(
      [
        linha({ preco: 869.99 }),
        linha({ chave: 'p2|', produtoId: 'p2', preco: 49.9, quantidade: 2 }),
      ],
      null,
    );
    expect(resumo).toEqual({ produtos: 3, subtotal: 969.79, custoEntrega: null, total: 969.79 });
  });

  it('adds the cost of the chosen method to the total', () => {
    const resumo = resumoCheckout([linha({ preco: 969.98 })], metodo({ custo: 4.99 }));
    expect(resumo.custoEntrega).toBe(4.99);
    expect(resumo.total).toBe(974.97);
  });

  it('shows a free method as 0 and keeps the total', () => {
    const resumo = resumoCheckout(
      [linha({ preco: 10 })],
      metodo({ nome: 'levantamento_loja', custo: 0 }),
    );
    expect(resumo.custoEntrega).toBe(0);
    expect(resumo.total).toBe(10);
  });

  it('rounds to cents', () => {
    const resumo = resumoCheckout(
      [linha({ preco: 0.1 }), linha({ chave: 'p2|', preco: 0.2 })],
      null,
    );
    expect(resumo.subtotal).toBe(0.3);
  });

  it('gives zeros for an empty cart', () => {
    expect(resumoCheckout([], null)).toEqual({
      produtos: 0,
      subtotal: 0,
      custoEntrega: null,
      total: 0,
    });
  });
});

describe('descricaoOpcoes', () => {
  it('lists every option of the line as "Nome: valor"', () => {
    const item = linha({
      configuracaoEscolhida: [
        { nome: 'Memória RAM', valorEscolhido: '32 GB' },
        { nome: 'Armazenamento', valorEscolhido: '1 TB SSD' },
      ],
    });
    expect(descricaoOpcoes(item)).toBe('Memória RAM: 32 GB · Armazenamento: 1 TB SSD');
  });

  it('says "Sem opções" for a simple product', () => {
    expect(descricaoOpcoes(linha())).toBe('Sem opções');
  });
});

describe('opcoesEntrega', () => {
  it('lists the active methods, cheapest first, and marks the ones that go to the address', () => {
    const metodos: DeliveryMethod[] = [
      metodo({ _id: '1', nome: 'transportadora', custo: 6.99 }),
      metodo({ _id: '2', nome: 'levantamento_loja', custo: 0 }),
      metodo({ _id: '3', nome: 'estafeta', custo: 4.99 }),
      metodo({ _id: '4', nome: 'estafeta', custo: 2, ativo: false }),
    ];
    expect(opcoesEntrega(metodos)).toEqual([
      { id: '2', texto: 'Levantamento na loja', custo: 0, aoDomicilio: false },
      { id: '3', texto: 'Estafeta, em mãos na tua morada', custo: 4.99, aoDomicilio: true },
      { id: '1', texto: 'Transportadora, na tua morada', custo: 6.99, aoDomicilio: true },
    ]);
  });
});

describe('entregaAoDomicilio', () => {
  it('is true for courier and carrier, false for store pickup', () => {
    expect(entregaAoDomicilio('estafeta')).toBe(true);
    expect(entregaAoDomicilio('transportadora')).toBe(true);
    expect(entregaAoDomicilio('levantamento_loja')).toBe(false);
  });
});

describe('numeroCurto', () => {
  it('keeps the last 6 characters of the id, as My Orders does', () => {
    expect(numeroCurto('6b3662cffb1832e32153a5b9')).toBe('53a5b9');
  });
});

describe('proximosPassos', () => {
  it('says where the order goes for home delivery and for store pickup', () => {
    expect(proximosPassos(true)[1]).toContain('morada');
    expect(proximosPassos(false)[1]).toContain('levantá-la na loja');
    expect(proximosPassos(true)).toHaveLength(3);
  });
});
