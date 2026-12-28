/**
 * Navigation model of the two app shells (docs/design/01-catalogue.png and
 * 06-store-orders.png). Pure functions, so the links each role sees can be
 * unit tested without rendering the header or the side navigation.
 */

/** A link of the customer header or of the staff side navigation. */
export interface NavLink {
  rota: string;
  texto: string;
}

/** A titled group of the staff side navigation (`titulo` null = no heading). */
export interface NavGroup {
  titulo: string | null;
  links: NavLink[];
}

/** Longest first name shown in the header before it is shortened with "…". */
const NOME_MAX = 15;

/** Roles that manage the store and therefore use the staff layout. */
const ROLES_GESTAO = ['loja', 'admin'];

/** Label of the account button: the user's first name, or "Conta" when unknown. */
export function textoConta(nome: string | null | undefined): string {
  const primeiroNome = (nome || '').trim().split(/\s+/)[0];
  if (!primeiroNome) return 'Conta';
  return primeiroNome.length > NOME_MAX ? primeiroNome.slice(0, NOME_MAX) + '…' : primeiroNome;
}

/** True for the store staff and admin roles. */
export function eGestao(role: string | null): boolean {
  return !!role && ROLES_GESTAO.includes(role);
}

/** True when the URL belongs to the management area, which uses the staff layout. */
export function eAreaGestao(url: string): boolean {
  return /^\/admin(\/|\?|#|$)/.test(url);
}

/**
 * Text links of the customer header, between the search field and the account
 * button. The cart and the account have their own buttons.
 */
export function linksCliente(
  estaLogado: boolean,
  role: string | null,
  totalComparar = 0,
): NavLink[] {
  const links: NavLink[] = [];

  if (totalComparar > 0) {
    links.push({ rota: '/comparar', texto: `Comparar (${totalComparar})` });
  }
  if (!estaLogado) return links;

  links.push({ rota: '/minhas-encomendas', texto: 'Encomendas' });
  if (role === 'estafeta') {
    links.push({ rota: '/entregas', texto: 'Entregas' });
  }
  if (eGestao(role)) {
    links.push({ rota: '/admin/encomendas', texto: 'Gestão' });
  }
  return links;
}

/**
 * Groups of the staff side navigation. Admin-only pages come last, under
 * their own heading, and are left out for the store role.
 */
export function gruposGestao(role: string | null): NavGroup[] {
  if (!eGestao(role)) return [];

  const grupos: NavGroup[] = [
    {
      titulo: null,
      links: [
        { rota: '/admin/encomendas', texto: 'Encomendas' },
        { rota: '/admin/dashboard-loja', texto: 'Resumo da loja' },
        { rota: '/admin/produtos', texto: 'Produtos' },
        { rota: '/admin/categorias', texto: 'Categorias' },
        { rota: '/admin/entregas', texto: 'Métodos de entrega' },
      ],
    },
  ];

  if (role === 'admin') {
    grupos.push({
      titulo: 'Só administradores',
      links: [
        { rota: '/admin/dashboard', texto: 'Resumo geral' },
        { rota: '/admin/utilizadores', texto: 'Utilizadores' },
        { rota: '/admin/loja', texto: 'Dados da loja' },
      ],
    });
  }

  return grupos;
}
