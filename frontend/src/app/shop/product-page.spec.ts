import { limitarQuantidade, stockDetalhe } from './product-page';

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
});
