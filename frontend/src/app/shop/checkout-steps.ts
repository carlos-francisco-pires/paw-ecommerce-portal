// Pure rules of the cart and checkout flow (docs/design/03-cart-checkout.png),
// kept out of the components so they can be unit tested.
import { DeliveryMethod } from '../models';
import { ItemCarrinho } from './cart';

/** Index of each step of the flow, in the order the stepper shows them. */
export const PASSO_CARRINHO = 0;
export const PASSO_ENTREGA = 1;
export const PASSO_CONFIRMAR = 2;

/** Values of the summary panel shown on every step. */
export interface ResumoCheckout {
  // Number of units in the cart (the "Produtos (N)" line)
  produtos: number;
  subtotal: number;
  // null while no delivery method is chosen ("Escolhes no passo seguinte")
  custoEntrega: number | null;
  total: number;
}

// Rounds to cents, so sums of prices such as 0,1 + 0,2 do not show 0,30000000000000004
function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/** Products, delivery and total for the summary. Prices already include VAT. */
export function resumoCheckout(
  itens: ItemCarrinho[],
  metodo: DeliveryMethod | null,
): ResumoCheckout {
  const produtos = itens.reduce((soma, item) => soma + item.quantidade, 0);
  const subtotal = arredondar(itens.reduce((soma, item) => soma + item.preco * item.quantidade, 0));
  const custoEntrega = metodo ? metodo.custo : null;
  return {
    produtos,
    subtotal,
    custoEntrega,
    total: arredondar(subtotal + (custoEntrega ?? 0)),
  };
}

/** The chosen options of a cart line in one line of text, or "Sem opções". */
export function descricaoOpcoes(item: Pick<ItemCarrinho, 'configuracaoEscolhida'>): string {
  const opcoes = item.configuracaoEscolhida ?? [];
  if (opcoes.length === 0) {
    return 'Sem opções';
  }
  return opcoes.map((opcao) => `${opcao.nome}: ${opcao.valorEscolhido}`).join(' · ');
}
