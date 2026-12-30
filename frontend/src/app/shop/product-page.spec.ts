import { DeliveryMethod, ProductOption } from '../models';
import {
  configuracaoDoCarrinho,
  escolhaInicial,
  limitarQuantidade,
  linhasEntrega,
  notaPreco,
  precoComOpcoes,
  stockDetalhe,
} from './product-page';

const OPCOES: ProductOption[] = [
  {
    nome: 'Memória RAM',
    valores: [
      { nome: '16 GB', precoExtra: 0 },
      { nome: '32 GB', precoExtra: 120 },
    ],
  },
  {
    nome: 'Armazenamento',
    valores: [{ nome: '512 GB SSD' }, { nome: '1 TB SSD', precoExtra: 90 }],
  },
];

describe('product page', () => {
  describe('limitarQuantidade', () => {
    it('keeps a quantity between 1 and the stock', () => {
      expect(limitarQuantidade(3, 11)).toBe(3);
      expect(limitarQuantidade(11, 11)).toBe(11);
    });

    it('never goes below 1', () => {
      expect(limitarQuantidade(0, 11)).toBe(1);
      expect(limitarQuantidade(-4, 11)).toBe(1);
    });

    it('never goes above the stock', () => {
      expect(limitarQuantidade(12, 11)).toBe(11);
      expect(limitarQuantidade(99, 1)).toBe(1);
    });

    it('turns typed values into whole numbers and ignores invalid ones', () => {
      expect(limitarQuantidade(2.7, 11)).toBe(2);
      expect(limitarQuantidade(Number.NaN, 11)).toBe(1);
    });

    it('shows 1 when the product is sold out', () => {
      expect(limitarQuantidade(5, 0)).toBe(1);
    });
  });

  describe('stockDetalhe', () => {
    it('says how many units are in stock', () => {
      expect(stockDetalhe(11)).toEqual({ tipo: 'disponivel', texto: 'Em stock: 11 unidades' });
    });

    it('warns when 5 units or fewer are left', () => {
      expect(stockDetalhe(5)).toEqual({ tipo: 'poucas', texto: 'Só restam 5 unidades' });
      expect(stockDetalhe(1)).toEqual({ tipo: 'poucas', texto: 'Só resta 1 unidade' });
    });

    it('says "Esgotado" at 0 or an invalid value', () => {
      expect(stockDetalhe(0).tipo).toBe('esgotado');
      expect(stockDetalhe(Number.NaN).texto).toBe('Esgotado');
    });
  });

  describe('options', () => {
    it('start on the first value of each option', () => {
      expect(escolhaInicial(OPCOES)).toEqual({ 'Memória RAM': '16 GB', Armazenamento: '512 GB SSD' });
      expect(escolhaInicial([{ nome: 'Vazia', valores: [] }])).toEqual({});
      expect(escolhaInicial(undefined)).toEqual({});
    });

    it('add the extra cost of the chosen values to the price', () => {
      const inicial = escolhaInicial(OPCOES);
      expect(precoComOpcoes(749.99, OPCOES, inicial)).toBe(749.99);
      expect(precoComOpcoes(749.99, OPCOES, { ...inicial, 'Memória RAM': '32 GB' })).toBe(869.99);
      expect(
        precoComOpcoes(749.99, OPCOES, { 'Memória RAM': '32 GB', Armazenamento: '1 TB SSD' }),
      ).toBe(959.99);
    });

    it('ignore values that are not in the product', () => {
      expect(precoComOpcoes(100, OPCOES, { 'Memória RAM': '64 GB' })).toBe(100);
    });

    it('say in the note which configuration the price is for', () => {
      expect(notaPreco(OPCOES, { 'Memória RAM': '32 GB', Armazenamento: '512 GB SSD' })).toBe(
        'IVA incluído. Preço com Memória RAM: 32 GB, Armazenamento: 512 GB SSD.',
      );
      expect(notaPreco([], {})).toBe('IVA incluído.');
    });

    it('send the chosen configuration to the cart in the order of the options', () => {
      expect(configuracaoDoCarrinho(OPCOES, { Armazenamento: '1 TB SSD', 'Memória RAM': '16 GB' })).toEqual([
        { nome: 'Memória RAM', valorEscolhido: '16 GB' },
        { nome: 'Armazenamento', valorEscolhido: '1 TB SSD' },
      ]);
    });
  });

  describe('linhasEntrega', () => {
    const metodos: DeliveryMethod[] = [
      { _id: '1', nome: 'estafeta', custo: 4.99, ativo: true },
      { _id: '2', nome: 'levantamento_loja', custo: 0, ativo: true },
      { _id: '3', nome: 'transportadora', custo: 6.99, ativo: false },
    ];

    it('lists the active methods with their cost, cheapest first', () => {
      expect(linhasEntrega(metodos)).toEqual([
        { texto: 'Levantamento na loja', custo: 0 },
        { texto: 'Estafeta, em mãos na tua morada', custo: 4.99 },
      ]);
    });

    it('treats a method without the active flag as active', () => {
      expect(linhasEntrega([{ _id: '4', nome: 'transportadora', custo: 6.99 }])).toEqual([
        { texto: 'Transportadora, na tua morada', custo: 6.99 },
      ]);
    });
  });
});
