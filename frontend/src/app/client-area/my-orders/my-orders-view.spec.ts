import { DeliveryMethod, Order, Product } from '../../models';
import {
  classeEstado,
  emCurso,
  janelaCancelamento,
  levantamentoNaLoja,
  ordenarEncomendas,
  passosEncomenda,
  resumoEncomendas,
  textoEntrega,
  textoMinutosRestantes,
} from './my-orders-view';

function produto(id: string, nome: string): Product {
  return { _id: id, nome } as Product;
}

function metodo(nome: DeliveryMethod['nome'], custo = 4.99): DeliveryMethod {
  return { _id: 'm-' + nome, nome, custo, ativo: true };
}

function encomenda(dados: Partial<Order> = {}): Order {
  return {
    _id: 'o1',
    cliente: 'c1',
    itens: [],
    total: 10,
    metodoEntrega: metodo('estafeta'),
    custoEntrega: 4.99,
    estado: 'pendente',
    createdAt: '2026-12-19T14:20:00.000Z',
    ...dados,
  };
}

describe('ordenarEncomendas', () => {
  it('puts the newest order first without changing the original list', () => {
    const antiga = encomenda({ _id: 'a', createdAt: '2026-11-15T10:00:00.000Z' });
    const nova = encomenda({ _id: 'n', createdAt: '2026-12-19T14:20:00.000Z' });
    const lista = [antiga, nova];

    expect(ordenarEncomendas(lista).map((e) => e._id)).toEqual(['n', 'a']);
    expect(lista.map((e) => e._id)).toEqual(['a', 'n']);
  });
});

describe('emCurso', () => {
  it('is true until the order is delivered or cancelled', () => {
    expect(emCurso({ estado: 'pendente' })).toBe(true);
    expect(emCurso({ estado: 'em_entrega' })).toBe(true);
    expect(emCurso({ estado: 'entregue' })).toBe(false);
    expect(emCurso({ estado: 'cancelada' })).toBe(false);
  });
});

describe('resumoEncomendas', () => {
  it('counts the orders, the ones in progress and the most bought product', () => {
    const ssd = produto('p1', 'SSD NVMe 1 TB');
    const rato = produto('p2', 'Rato sem fios');
    const texto = resumoEncomendas([
      encomenda({
        estado: 'confirmada',
        itens: [{ produto: ssd, quantidade: 1, precoUnitario: 80 }],
      }),
      encomenda({
        estado: 'entregue',
        itens: [
          { produto: ssd, quantidade: 1, precoUnitario: 80 },
          { produto: rato, quantidade: 1, precoUnitario: 10 },
        ],
      }),
      // Cancelled orders do not count as bought
      encomenda({
        estado: 'cancelada',
        itens: [{ produto: rato, quantidade: 5, precoUnitario: 10 }],
      }),
    ]);

    expect(texto).toBe(
      '3 encomendas, 1 em curso. O que mais compraste: SSD NVMe 1 TB (2 unidades).',
    );
  });

  it('uses the singular and skips deleted products', () => {
    const texto = resumoEncomendas([
      encomenda({
        estado: 'entregue',
        itens: [{ produto: null, quantidade: 3, precoUnitario: 5 }],
      }),
    ]);
    expect(texto).toBe('1 encomenda, 0 em curso.');
  });

  it('is empty when there are no orders', () => {
    expect(resumoEncomendas([])).toBe('');
  });
});

describe('classeEstado', () => {
  it('maps each status to a chip colour', () => {
    expect(classeEstado('confirmada')).toBe('chip-ativo');
    expect(classeEstado('em_preparacao')).toBe('chip-ativo');
    expect(classeEstado('pendente')).toBe('chip-espera');
    expect(classeEstado('entregue')).toBe('chip-neutro');
    expect(classeEstado('cancelada')).toBe('chip-cancelada');
  });
});

describe('delivery texts', () => {
  it('describes how the order arrives', () => {
    expect(textoEntrega(metodo('estafeta'))).toBe('entrega por estafeta');
    expect(textoEntrega(metodo('transportadora'))).toBe('entrega por transportadora');
    expect(textoEntrega(metodo('levantamento_loja', 0))).toBe('levantamento na loja');
    expect(textoEntrega(null)).toBe('método de entrega indisponível');
  });

  it('detects store pickup', () => {
    expect(levantamentoNaLoja(metodo('levantamento_loja', 0))).toBe(true);
    expect(levantamentoNaLoja(metodo('estafeta'))).toBe(false);
    expect(levantamentoNaLoja(null)).toBe(false);
  });
});

describe('passosEncomenda', () => {
  const criada = '2026-12-19T14:20:00.000Z';
  const confirmada = '2026-12-19T14:32:00.000Z';

  it('has five steps for home delivery and marks the ones done with their times', () => {
    const passos = passosEncomenda(
      encomenda({ estado: 'confirmada', createdAt: criada, dataConfirmacao: confirmada }),
    );

    expect(passos.map((p) => p.texto)).toEqual([
      'Registada',
      'Confirmada',
      'Em preparação',
      'Em entrega',
      'Entregue',
    ]);
    expect(passos.map((p) => p.feito)).toEqual([true, true, false, false, false]);
    expect(passos.map((p) => p.atual)).toEqual([false, true, false, false, false]);
    expect(passos[0].data).toBe(criada);
    expect(passos[1].data).toBe(confirmada);
    expect(passos[2].data).toBeNull();
  });

  it('skips Em entrega for store pickup', () => {
    const passos = passosEncomenda(
      encomenda({ estado: 'entregue', metodoEntrega: metodo('levantamento_loja', 0) }),
    );

    expect(passos.map((p) => p.texto)).toEqual([
      'Registada',
      'Confirmada',
      'Em preparação',
      'Entregue',
    ]);
    expect(passos.every((p) => p.feito)).toBe(true);
    expect(passos[3].atual).toBe(true);
  });

  it('shows only the first step for a pending order', () => {
    const passos = passosEncomenda(encomenda({ estado: 'pendente', createdAt: criada }));
    expect(passos.map((p) => p.feito)).toEqual([true, false, false, false, false]);
    expect(passos[1].data).toBeNull();
  });

  it('keeps the steps reached before a cancellation', () => {
    const antes = passosEncomenda(encomenda({ estado: 'cancelada', dataConfirmacao: null }));
    const depois = passosEncomenda(encomenda({ estado: 'cancelada', dataConfirmacao: confirmada }));
    expect(antes.filter((p) => p.feito).length).toBe(1);
    expect(depois.filter((p) => p.feito).length).toBe(2);
  });
});

describe('janelaCancelamento', () => {
  const confirmada = '2026-12-19T14:32:00.000Z';
  const em = (iso: string) => new Date(iso).getTime();

  it('lets a pending order be cancelled with no deadline', () => {
    expect(janelaCancelamento({ estado: 'pendente' }, Date.now())).toEqual({ tipo: 'pendente' });
  });

  it('gives the deadline 10 minutes after the confirmation and the minutes left', () => {
    const janela = janelaCancelamento(
      { estado: 'confirmada', dataConfirmacao: confirmada },
      em('2026-12-19T14:35:00.000Z'),
    );
    expect(janela?.tipo).toBe('confirmada');
    if (janela?.tipo !== 'confirmada') return;
    expect(janela.prazo.toISOString()).toBe('2026-12-19T14:42:00.000Z');
    expect(janela.minutosRestantes).toBe(7);
  });

  it('rounds the minutes up until the deadline', () => {
    const janela = janelaCancelamento(
      { estado: 'confirmada', dataConfirmacao: confirmada },
      em('2026-12-19T14:41:50.000Z'),
    );
    expect(janela?.tipo === 'confirmada' && janela.minutosRestantes).toBe(1);
  });

  it('closes after the deadline and for later states', () => {
    expect(
      janelaCancelamento(
        { estado: 'confirmada', dataConfirmacao: confirmada },
        em('2026-12-19T14:42:01.000Z'),
      ),
    ).toBeNull();
    expect(
      janelaCancelamento(
        { estado: 'em_preparacao', dataConfirmacao: confirmada },
        em('2026-12-19T14:33:00.000Z'),
      ),
    ).toBeNull();
    expect(janelaCancelamento({ estado: 'cancelada' }, Date.now())).toBeNull();
  });
});

describe('textoMinutosRestantes', () => {
  it('uses the singular for one minute', () => {
    expect(textoMinutosRestantes(7)).toBe('(faltam 7 min)');
    expect(textoMinutosRestantes(1)).toBe('(falta 1 min)');
  });
});
