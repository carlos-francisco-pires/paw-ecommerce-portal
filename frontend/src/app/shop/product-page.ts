// Rules of the product page (docs/design/02-product.png), kept apart from the
// component so they can be tested without rendering the page.
import { DeliveryMethod, DeliveryMethodName, ProductOption } from '../models';
import { OpcaoEscolhida } from './cart';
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

/** Chosen value of each option, by option name. */
export type EscolhaOpcoes = Record<string, string>;

/** Starts every option on its first value (the one the base price includes). */
export function escolhaInicial(opcoes: ProductOption[] = []): EscolhaOpcoes {
  const escolha: EscolhaOpcoes = {};
  for (const opcao of opcoes) {
    if (opcao.valores.length > 0) {
      escolha[opcao.nome] = opcao.valores[0].nome;
    }
  }
  return escolha;
}

/** Base price plus the extra cost of every chosen value. */
export function precoComOpcoes(
  preco: number,
  opcoes: ProductOption[] = [],
  escolha: EscolhaOpcoes,
): number {
  let total = preco;
  for (const opcao of opcoes) {
    const valor = opcao.valores.find((v) => v.nome === escolha[opcao.nome]);
    total += valor?.precoExtra ?? 0;
  }
  // Keep cents exact (0.1 + 0.2 style errors would show as 869,9899999)
  return Math.round(total * 100) / 100;
}

/** Note under the price: which configuration the price is for. */
export function notaPreco(opcoes: ProductOption[] = [], escolha: EscolhaOpcoes): string {
  const partes = opcoes
    .filter((opcao) => escolha[opcao.nome])
    .map((opcao) => `${opcao.nome}: ${escolha[opcao.nome]}`);
  return partes.length > 0
    ? `IVA incluído. Preço com ${partes.join(', ')}.`
    : 'IVA incluído.';
}

/** Chosen configuration as the cart line stores it, in the order of the options. */
export function configuracaoDoCarrinho(
  opcoes: ProductOption[] = [],
  escolha: EscolhaOpcoes,
): OpcaoEscolhida[] {
  return opcoes
    .filter((opcao) => escolha[opcao.nome])
    .map((opcao) => ({ nome: opcao.nome, valorEscolhido: escolha[opcao.nome] }));
}

// How each delivery method reads in the delivery box of the page
export const TEXTO_ENTREGA: Record<DeliveryMethodName, string> = {
  estafeta: 'Estafeta, em mãos na tua morada',
  levantamento_loja: 'Levantamento na loja',
  transportadora: 'Transportadora, na tua morada',
};

export interface LinhaEntrega {
  texto: string;
  custo: number;
}

/** Rows of the delivery box: every active method with its cost, cheapest first. */
export function linhasEntrega(metodos: DeliveryMethod[]): LinhaEntrega[] {
  return metodos
    .filter((metodo) => metodo.ativo !== false)
    .map((metodo) => ({ texto: TEXTO_ENTREGA[metodo.nome] ?? metodo.nome, custo: metodo.custo }))
    .sort((a, b) => a.custo - b.custo);
}
