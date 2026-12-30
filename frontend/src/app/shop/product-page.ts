// Rules of the product page (docs/design/02-product.png), kept apart from the
// component so they can be tested without rendering the page.
import { LIMITE_POUCAS_UNIDADES } from './catalogue';

/** Quantity the stepper may show: a whole number from 1 to the stock (1 when sold out). */
export function limitarQuantidade(quantidade: number, stock: number): number {
  const maximo = Math.max(Math.floor(stock) || 0, 1);
  if (!Number.isFinite(quantidade)) {
    return 1;
  }
  return Math.min(Math.max(Math.floor(quantidade), 1), maximo);
}

export type TipoStockDetalhe = 'disponivel' | 'poucas' | 'esgotado';

/** Stock line of the page: unlike the catalogue, it always says how many units are left. */
export function stockDetalhe(stock: number): { tipo: TipoStockDetalhe; texto: string } {
  if (!Number.isFinite(stock) || stock <= 0) {
    return { tipo: 'esgotado', texto: 'Esgotado' };
  }
  if (stock === 1) {
    return { tipo: 'poucas', texto: 'Só resta 1 unidade' };
  }
  if (stock <= LIMITE_POUCAS_UNIDADES) {
    return { tipo: 'poucas', texto: `Só restam ${stock} unidades` };
  }
  return { tipo: 'disponivel', texto: `Em stock: ${stock} unidades` };
}
