import { Product } from '../models';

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
