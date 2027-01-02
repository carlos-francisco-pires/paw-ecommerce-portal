import { eAreaGestao, eGestao, gruposGestao, linksCliente, textoConta } from './navigation';

/** All routes of the staff side navigation, in order. */
function rotasGestao(role: string | null): string[] {
  return gruposGestao(role).flatMap((grupo) => grupo.links.map((link) => link.rota));
}

describe('navigation', () => {
  describe('gruposGestao', () => {
    it('hides Users and Store details from the store role', () => {
      const rotas = rotasGestao('loja');

      expect(rotas).toContain('/admin/encomendas');
      expect(rotas).toContain('/admin/produtos');
      // The store summary is part of the orders panel since US31
      expect(rotas).not.toContain('/admin/dashboard-loja');
      expect(rotas).not.toContain('/admin/utilizadores');
      expect(rotas).not.toContain('/admin/loja');
      expect(gruposGestao('loja')).toHaveLength(1);
    });

    it('shows the admin-only pages last, under their own heading', () => {
      const grupos = gruposGestao('admin');
      const ultimo = grupos[grupos.length - 1];

      expect(ultimo.titulo).toBe('Só administradores');
      expect(ultimo.links.map((link) => link.rota)).toEqual([
        '/admin/dashboard',
        '/admin/utilizadores',
        '/admin/loja',
      ]);
    });

    it('returns nothing for roles that do not manage the store', () => {
      expect(gruposGestao('cliente')).toEqual([]);
      expect(gruposGestao('estafeta')).toEqual([]);
      expect(gruposGestao(null)).toEqual([]);
    });
  });

  describe('linksCliente', () => {
    it('shows no session links to a visitor', () => {
      expect(linksCliente(false, null)).toEqual([]);
    });

    it('shows My Orders to a signed-in customer', () => {
      expect(linksCliente(true, 'cliente').map((link) => link.rota)).toEqual([
        '/minhas-encomendas',
      ]);
    });

    it('adds the management area for staff and the deliveries for couriers', () => {
      expect(linksCliente(true, 'loja').map((link) => link.rota)).toContain('/admin/encomendas');
      expect(linksCliente(true, 'estafeta').map((link) => link.rota)).toContain('/entregas');
    });

    it('shows the comparison only while it has products', () => {
      expect(linksCliente(false, null, 0)).toEqual([]);
      expect(linksCliente(false, null, 2)).toEqual([{ rota: '/comparar', texto: 'Comparar (2)' }]);
    });
  });

  it('eAreaGestao matches only the management URLs', () => {
    expect(eAreaGestao('/admin/encomendas')).toBe(true);
    expect(eAreaGestao('/admin')).toBe(true);
    expect(eAreaGestao('/admin?x=1')).toBe(true);
    expect(eAreaGestao('/')).toBe(false);
    expect(eAreaGestao('/administrador')).toBe(false);
    expect(eAreaGestao('/minhas-encomendas')).toBe(false);
  });

  it('eGestao is true only for store staff and admins', () => {
    expect(eGestao('loja')).toBe(true);
    expect(eGestao('admin')).toBe(true);
    expect(eGestao('cliente')).toBe(false);
    expect(eGestao(null)).toBe(false);
  });

  it('textoConta shortens long first names and falls back to "Conta"', () => {
    expect(textoConta('Marta Silva')).toBe('Marta');
    expect(textoConta('Maximiliano-Alexandre Sousa')).toBe('Maximiliano-Ale…');
    expect(textoConta('')).toBe('Conta');
    expect(textoConta(null)).toBe('Conta');
  });
});
