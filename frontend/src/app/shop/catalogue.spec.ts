import {
  acaoPrincipal,
  aplicarFiltros,
  contarPorCategoria,
  custosEntrega,
  estadoStock,
  ordenar,
} from './catalogue';

describe('catalogue', () => {
  describe('estadoStock', () => {
    it('says "Em stock" above 5 units', () => {
      expect(estadoStock(6)).toEqual({ tipo: 'disponivel', texto: 'Em stock' });
      expect(estadoStock(30).tipo).toBe('disponivel');
    });

    it('shows the units left from 1 to 5', () => {
      expect(estadoStock(5)).toEqual({ tipo: 'poucas', texto: 'Últimas 5 unidades' });
      expect(estadoStock(2).texto).toBe('Últimas 2 unidades');
      expect(estadoStock(1)).toEqual({ tipo: 'poucas', texto: 'Última unidade' });
    });

    it('says "Esgotado" at 0 (or an invalid value)', () => {
      expect(estadoStock(0)).toEqual({ tipo: 'esgotado', texto: 'Esgotado' });
      expect(estadoStock(-1).tipo).toBe('esgotado');
      expect(estadoStock(Number.NaN).tipo).toBe('esgotado');
    });
  });

  describe('acaoPrincipal', () => {
    it('adds a simple product to the cart', () => {
      expect(acaoPrincipal({ stock: 3, configuravel: false })).toBe('adicionar');
      expect(acaoPrincipal({ stock: 3 })).toBe('adicionar');
    });

    it('opens the page of a configurable product', () => {
      expect(acaoPrincipal({ stock: 8, configuravel: true })).toBe('escolher');
    });

    it('disables the button when out of stock, configurable or not', () => {
      expect(acaoPrincipal({ stock: 0, configuravel: false })).toBe('sem-stock');
      expect(acaoPrincipal({ stock: 0, configuravel: true })).toBe('sem-stock');
    });
  });
});

describe('catalogue counts and delivery strip', () => {
  it('counts the products of each category', () => {
    const cat = (id: string) => ({ _id: id, nome: id });
    const contagem = contarPorCategoria([
      { categoria: cat('a') },
      { categoria: cat('b') },
      { categoria: cat('a') },
      { categoria: null },
    ]);

    expect(contagem.get('a')).toBe(2);
    expect(contagem.get('b')).toBe(1);
    expect(contagem.has('c')).toBe(false);
  });

  it('lists only active delivery methods, cheapest first', () => {
    const linhas = custosEntrega([
      { _id: '1', nome: 'transportadora', custo: 6.99, ativo: true },
      { _id: '2', nome: 'estafeta', custo: 4.99, ativo: false },
      { _id: '3', nome: 'levantamento_loja', custo: 0 },
    ]);

    expect(linhas).toEqual([
      { texto: 'Levantamento na loja', custo: 0 },
      { texto: 'Envio por transportadora', custo: 6.99 },
    ]);
  });
});

describe('catalogue filters and sort', () => {
  const cat = (id: string) => ({ _id: id, nome: id });
  const produtos = [
    { nome: 'Rato', preco: 49.9, stock: 0, categoria: cat('perifericos') },
    { nome: 'Monitor', preco: 279.9, stock: 10, categoria: cat('monitores') },
    { nome: 'Teclado', preco: 89.9, stock: 2, categoria: cat('perifericos') },
  ];

  it('combines the category and the in-stock filter', () => {
    expect(aplicarFiltros(produtos, { categoria: '', soComStock: false })).toHaveLength(3);
    expect(
      aplicarFiltros(produtos, { categoria: 'perifericos', soComStock: false }).map((p) => p.nome),
    ).toEqual(['Rato', 'Teclado']);
    expect(
      aplicarFiltros(produtos, { categoria: 'perifericos', soComStock: true }).map((p) => p.nome),
    ).toEqual(['Teclado']);
  });

  it('sorts by price and name without changing the original list', () => {
    expect(ordenar(produtos, 'preco_asc').map((p) => p.nome)).toEqual([
      'Rato',
      'Teclado',
      'Monitor',
    ]);
    expect(ordenar(produtos, 'preco_desc').map((p) => p.nome)).toEqual([
      'Monitor',
      'Teclado',
      'Rato',
    ]);
    expect(ordenar(produtos, 'nome').map((p) => p.nome)).toEqual(['Monitor', 'Rato', 'Teclado']);
    expect(ordenar(produtos, 'relevancia')).toEqual(produtos);
    expect(produtos[0].nome).toBe('Rato');
  });
});
