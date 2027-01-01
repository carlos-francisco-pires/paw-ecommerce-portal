// Pure rules of the My Orders screen (docs/design/04-my-orders.png),
// kept out of the component so they can be unit tested.
import { DeliveryMethod, Order, OrderStatus } from '../../models';

// States in which the order is still moving (not delivered and not cancelled)
const ESTADOS_EM_CURSO: readonly OrderStatus[] = [
  'pendente',
  'confirmada',
  'em_preparacao',
  'em_entrega',
];

/** Newest order first; orders without a date go to the end. */
export function ordenarEncomendas(encomendas: Order[]): Order[] {
  const tempo = (encomenda: Order) =>
    encomenda.createdAt ? new Date(encomenda.createdAt).getTime() : 0;
  return [...encomendas].sort((a, b) => tempo(b) - tempo(a));
}

/** True while the order is not delivered nor cancelled. */
export function emCurso(encomenda: Pick<Order, 'estado'>): boolean {
  return ESTADOS_EM_CURSO.includes(encomenda.estado);
}

/**
 * Line under the title, e.g. "3 encomendas, 1 em curso. O que mais compraste:
 * SSD NVMe 1 TB (2 unidades)." Cancelled orders do not count for the most bought product.
 */
export function resumoEncomendas(encomendas: Order[]): string {
  if (encomendas.length === 0) {
    return '';
  }

  const total = encomendas.length;
  const ativas = encomendas.filter(emCurso).length;
  let texto = `${total} ${total === 1 ? 'encomenda' : 'encomendas'}, ${ativas} em curso.`;

  const unidades = new Map<string, { nome: string; quantidade: number }>();
  for (const encomenda of encomendas) {
    if (encomenda.estado === 'cancelada') continue;
    for (const item of encomenda.itens) {
      // A product deleted later has no name to show
      if (!item.produto) continue;
      const atual = unidades.get(item.produto._id) ?? { nome: item.produto.nome, quantidade: 0 };
      atual.quantidade += item.quantidade;
      unidades.set(item.produto._id, atual);
    }
  }

  let maisComprado: { nome: string; quantidade: number } | null = null;
  for (const produto of unidades.values()) {
    if (!maisComprado || produto.quantidade > maisComprado.quantidade) {
      maisComprado = produto;
    }
  }

  if (maisComprado) {
    const un = maisComprado.quantidade === 1 ? 'unidade' : 'unidades';
    texto += ` O que mais compraste: ${maisComprado.nome} (${maisComprado.quantidade} ${un}).`;
  }
  return texto;
}

/** CSS class of the status chip: green for confirmed, amber while waiting, red when cancelled. */
export function classeEstado(estado: OrderStatus): string {
  switch (estado) {
    case 'pendente':
      return 'chip-espera';
    case 'cancelada':
      return 'chip-cancelada';
    case 'entregue':
      return 'chip-neutro';
    default:
      return 'chip-ativo';
  }
}

/** True when the customer picks the order up at the store. */
export function levantamentoNaLoja(metodo: DeliveryMethod | null): boolean {
  return metodo?.nome === 'levantamento_loja';
}

/** How the order arrives, for the header of the detail ("entrega por estafeta"). */
export function textoEntrega(metodo: DeliveryMethod | null): string {
  switch (metodo?.nome) {
    case 'levantamento_loja':
      return 'levantamento na loja';
    case 'estafeta':
      return 'entrega por estafeta';
    case 'transportadora':
      return 'entrega por transportadora';
    default:
      return 'método de entrega indisponível';
  }
}
