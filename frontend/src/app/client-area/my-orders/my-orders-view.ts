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

/** One step of the status track. */
export interface PassoEncomenda {
  texto: string;
  feito: boolean;
  // The last step done, shown in bold
  atual: boolean;
  // When the step happened, when the app knows it (created and confirmed)
  data: string | null;
}

// Position of each status in the five-step track; em_entrega is left out for store pickup
const PASSOS: { estado: OrderStatus; texto: string }[] = [
  { estado: 'pendente', texto: 'Registada' },
  { estado: 'confirmada', texto: 'Confirmada' },
  { estado: 'em_preparacao', texto: 'Em preparação' },
  { estado: 'em_entrega', texto: 'Em entrega' },
  { estado: 'entregue', texto: 'Entregue' },
];

/**
 * Steps of the track with the ones already done. A cancelled order keeps the steps
 * it reached before the cancellation (registered, and confirmed if it has a date).
 */
export function passosEncomenda(
  encomenda: Pick<Order, 'estado' | 'metodoEntrega' | 'createdAt' | 'dataConfirmacao'>,
): PassoEncomenda[] {
  const passos = levantamentoNaLoja(encomenda.metodoEntrega)
    ? PASSOS.filter((passo) => passo.estado !== 'em_entrega')
    : PASSOS;

  let ultimoFeito: number;
  if (encomenda.estado === 'cancelada') {
    ultimoFeito = encomenda.dataConfirmacao ? 1 : 0;
  } else {
    ultimoFeito = passos.findIndex((passo) => passo.estado === encomenda.estado);
  }

  const datas: Partial<Record<OrderStatus, string | null | undefined>> = {
    pendente: encomenda.createdAt,
    confirmada: encomenda.dataConfirmacao,
  };

  return passos.map((passo, indice) => ({
    texto: passo.texto,
    feito: indice <= ultimoFeito,
    atual: indice === ultimoFeito,
    data: indice <= ultimoFeito ? (datas[passo.estado] ?? null) : null,
  }));
}

/** The customer may cancel a confirmed order up to 10 minutes after the store confirms it. */
export const JANELA_CANCELAMENTO_MS = 10 * 60 * 1000;

/** Whether the order can still be cancelled and, for a confirmed one, until when. */
export type JanelaCancelamento =
  | { tipo: 'pendente' }
  | { tipo: 'confirmada'; confirmadaEm: Date; prazo: Date; minutosRestantes: number };

/**
 * The cancellation window at the moment `agora` (ms), or null when the order can no
 * longer be cancelled. Mirrors the rule of PATCH /api/orders/:id/cancelar:
 * a pending order any time, a confirmed one until dataConfirmacao + 10 min.
 */
export function janelaCancelamento(
  encomenda: Pick<Order, 'estado' | 'dataConfirmacao'>,
  agora: number,
): JanelaCancelamento | null {
  if (encomenda.estado === 'pendente') {
    return { tipo: 'pendente' };
  }
  if (encomenda.estado !== 'confirmada' || !encomenda.dataConfirmacao) {
    return null;
  }

  const confirmadaEm = new Date(encomenda.dataConfirmacao);
  const prazo = new Date(confirmadaEm.getTime() + JANELA_CANCELAMENTO_MS);
  const restante = prazo.getTime() - agora;
  if (restante < 0) {
    return null;
  }
  // Rounded up, so the banner says "falta 1 min" until the very end
  const minutosRestantes = Math.max(1, Math.ceil(restante / 60000));
  return { tipo: 'confirmada', confirmadaEm, prazo, minutosRestantes };
}

/** "(faltam 7 min)" or "(falta 1 min)". */
export function textoMinutosRestantes(minutos: number): string {
  return minutos === 1 ? '(falta 1 min)' : `(faltam ${minutos} min)`;
}
