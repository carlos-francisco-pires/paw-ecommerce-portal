import { DeliveryMethod, DeliveryMethodName, Product } from '../models';

// Rules of the catalogue (docs/design/01-catalogue.png), kept apart from the
// component so they can be tested without rendering the page.

/** Above this number of units the product is simply "in stock". */
export const LIMITE_POUCAS_UNIDADES = 5;

export type TipoStock = 'disponivel' | 'poucas' | 'esgotado';

export interface EstadoStock {
  tipo: TipoStock;
  texto: string;
}

/** Stock message of a product row: Em stock, Últimas N unidades or Esgotado. */
export function estadoStock(stock: number): EstadoStock {
  if (!Number.isFinite(stock) || stock <= 0) {
    return { tipo: 'esgotado', texto: 'Esgotado' };
  }
  if (stock <= LIMITE_POUCAS_UNIDADES) {
    return {
      tipo: 'poucas',
      texto: stock === 1 ? 'Última unidade' : `Últimas ${stock} unidades`,
    };
  }
  return { tipo: 'disponivel', texto: 'Em stock' };
}

export type AcaoPrincipal = 'adicionar' | 'escolher' | 'sem-stock';

/**
 * Main button of a product row: a simple product goes straight to the cart,
 * a configurable one opens its page to choose the options first.
 */
export function acaoPrincipal(produto: Pick<Product, 'stock' | 'configuravel'>): AcaoPrincipal {
  if (estadoStock(produto.stock).tipo === 'esgotado') {
    return 'sem-stock';
  }
  return produto.configuravel ? 'escolher' : 'adicionar';
}

export const TEXTO_ACAO: Record<AcaoPrincipal, string> = {
  adicionar: 'Adicionar ao carrinho',
  escolher: 'Escolher opções',
  'sem-stock': 'Sem stock',
};

/** Most products the catalogue loads at once (it filters and counts them in the page). */
export const LIMITE_CATALOGO = 500;

/** Number of products per category id, for the category chips. */
export function contarPorCategoria(produtos: Pick<Product, 'categoria'>[]): Map<string, number> {
  const contagem = new Map<string, number>();
  for (const produto of produtos) {
    const id = produto.categoria?._id;
    if (id) {
      contagem.set(id, (contagem.get(id) ?? 0) + 1);
    }
  }
  return contagem;
}

// How each delivery method reads in the delivery strip
const TEXTO_METODO_ENTREGA: Record<DeliveryMethodName, string> = {
  estafeta: 'Entrega por estafeta',
  levantamento_loja: 'Levantamento na loja',
  transportadora: 'Envio por transportadora',
};

export interface CustoEntrega {
  texto: string;
  custo: number;
}

/** Active delivery methods for the strip above the list, cheapest first. */
export function custosEntrega(metodos: DeliveryMethod[]): CustoEntrega[] {
  return metodos
    .filter((metodo) => metodo.ativo !== false)
    .map((metodo) => ({
      texto: TEXTO_METODO_ENTREGA[metodo.nome] ?? metodo.nome,
      custo: metodo.custo,
    }))
    .sort((a, b) => a.custo - b.custo);
}

export type Ordenacao = 'relevancia' | 'preco_asc' | 'preco_desc' | 'nome';

export const OPCOES_ORDENACAO: { valor: Ordenacao; texto: string }[] = [
  { valor: 'relevancia', texto: 'Relevância' },
  { valor: 'preco_asc', texto: 'Preço: mais baixo primeiro' },
  { valor: 'preco_desc', texto: 'Preço: mais alto primeiro' },
  { valor: 'nome', texto: 'Nome (A–Z)' },
];

export interface FiltrosCatalogo {
  /** Category id; empty means all. */
  categoria: string;
  soComStock: boolean;
  ordenacao: Ordenacao;
}

export const FILTROS_INICIAIS: FiltrosCatalogo = {
  categoria: '',
  soComStock: false,
  ordenacao: 'relevancia',
};

/** Products left after the side filters, never changing the given list. */
export function aplicarFiltros<T extends Pick<Product, 'categoria' | 'stock'>>(
  produtos: T[],
  filtros: Omit<FiltrosCatalogo, 'ordenacao'>,
): T[] {
  return produtos.filter(
    (produto) =>
      (!filtros.categoria || produto.categoria?._id === filtros.categoria) &&
      (!filtros.soComStock || produto.stock > 0),
  );
}

/** Sorted copy of the list; Relevância keeps the order of the API. */
export function ordenar<T extends Pick<Product, 'preco' | 'nome'>>(
  produtos: T[],
  ordenacao: Ordenacao,
): T[] {
  const copia = [...produtos];
  switch (ordenacao) {
    case 'preco_asc':
      return copia.sort((a, b) => a.preco - b.preco);
    case 'preco_desc':
      return copia.sort((a, b) => b.preco - a.preco);
    case 'nome':
      return copia.sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
    default:
      return copia;
  }
}
