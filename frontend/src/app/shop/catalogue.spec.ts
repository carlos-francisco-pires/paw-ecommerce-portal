import { acaoPrincipal, estadoStock } from './catalogue';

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
