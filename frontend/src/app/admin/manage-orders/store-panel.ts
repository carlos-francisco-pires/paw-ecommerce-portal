// Pure rules of the store orders panel (docs/design/06-store-orders.png),
// kept out of the component so they can be unit tested.
import { BestSeller, DeliveryMethod, Order, OrderStatus } from '../../models';
import { ORDER_STATUS_LABELS } from '../../shared/labels';

// Delivery methods that take the order to the customer's address (the API has the same list)
const ENTREGA_DOMICILIO = ['estafeta', 'transportadora'];

/** Counters at the top of the panel. */
export interface ContadoresLoja {
  porConfirmar: number;
  aEsperaDeEstafeta: number;
  emEntrega: number;
}

/** True for a home delivery that is ready and that no courier has taken yet. */
export function aEsperaDeEstafeta(encomenda: Order): boolean {
  return (
    encomenda.estado === 'em_preparacao' &&
    ENTREGA_DOMICILIO.includes(encomenda.metodoEntrega?.nome ?? '') &&
    !encomenda.estafeta
  );
}

/** How many orders are to confirm, waiting for a courier and in delivery. */
export function contarEncomendas(encomendas: Order[]): ContadoresLoja {
  return {
    porConfirmar: encomendas.filter((e) => e.estado === 'pendente').length,
    aEsperaDeEstafeta: encomendas.filter(aEsperaDeEstafeta).length,
    emEntrega: encomendas.filter((e) => e.estado === 'em_entrega').length,
  };
}

/** Status chips above the table; `todas` shows every order. */
export type FiltroEstado = 'pendente' | 'confirmada' | 'em_preparacao' | 'em_entrega' | 'todas';

export const FILTROS: readonly { valor: FiltroEstado; texto: string }[] = [
  { valor: 'pendente', texto: 'Por confirmar' },
  { valor: 'confirmada', texto: 'Confirmadas' },
  { valor: 'em_preparacao', texto: 'Em preparação' },
  { valor: 'em_entrega', texto: 'Em entrega' },
  { valor: 'todas', texto: 'Todas' },
];

/** Newest order first; orders without a date go to the end. */
function maisRecentesPrimeiro(encomendas: Order[]): Order[] {
  const tempo = (encomenda: Order) =>
    encomenda.createdAt ? new Date(encomenda.createdAt).getTime() : 0;
  return [...encomendas].sort((a, b) => tempo(b) - tempo(a));
}

/**
 * Orders of one chip, newest first. Orders in `manter` stay visible even after
 * an action moved them to another status, so the row can show the new state.
 */
export function filtrarEncomendas(
  encomendas: Order[],
  filtro: FiltroEstado,
  manter: ReadonlySet<string> = new Set(),
): Order[] {
  const escolhidas =
    filtro === 'todas'
      ? encomendas
      : encomendas.filter((e) => e.estado === filtro || manter.has(e._id));
  return maisRecentesPrimeiro(escolhidas);
}

/** Count shown inside each chip. */
export function contarPorFiltro(encomendas: Order[]): Record<FiltroEstado, number> {
  const contagem: Record<FiltroEstado, number> = {
    pendente: 0,
    confirmada: 0,
    em_preparacao: 0,
    em_entrega: 0,
    todas: encomendas.length,
  };
  for (const encomenda of encomendas) {
    if (encomenda.estado in contagem) {
      contagem[encomenda.estado as FiltroEstado]++;
    }
  }
  return contagem;
}

/** Chip shown when the panel opens: what needs attention, or every order when nothing does. */
export function filtroInicial(encomendas: Order[]): FiltroEstado {
  return encomendas.some((e) => e.estado === 'pendente') ? 'pendente' : 'todas';
}

/** The one next step Store Staff can take on an order, with the status it sets. */
export interface ProximaAcao {
  texto: string;
  estado: 'confirmada' | 'em_preparacao' | 'entregue';
}

/**
 * Next step of the row, mirroring the transitions the API allows for Store Staff:
 * confirm a pending order, prepare a confirmed one, and close a store pickup.
 * Home deliveries in preparation wait for a courier, so they have no button.
 */
export function proximaAcao(encomenda: Order): ProximaAcao | null {
  switch (encomenda.estado) {
    case 'pendente':
      return { texto: 'Confirmar', estado: 'confirmada' };
    case 'confirmada':
      return { texto: 'Preparar', estado: 'em_preparacao' };
    case 'em_preparacao':
      return encomenda.metodoEntrega?.nome === 'levantamento_loja'
        ? { texto: 'Marcar entregue', estado: 'entregue' }
        : null;
    default:
      return null;
  }
}

/** Short order number, as in the design: #852B90. */
export function numeroEncomenda(id: string): string {
  return '#' + id.slice(-6).toUpperCase();
}

/** Items summary, e.g. "Portátil IdeaPad 5, 2 × Rato MX Master 3S". */
export function resumoItens(encomenda: Order): string {
  return encomenda.itens
    .map((item) => {
      const nome = item.produto?.nome ?? 'Produto removido';
      return item.quantidade > 1 ? `${item.quantidade} × ${nome}` : nome;
    })
    .join(', ');
}

/** Customer name; the customer may have been deleted. */
export function nomeCliente(encomenda: Order): string {
  return typeof encomenda.cliente === 'object' && encomenda.cliente?.nome
    ? encomenda.cliente.nome
    : 'Cliente removido';
}

/** Short delivery label of the table: Estafeta, Transportadora or Loja. */
export function entregaCurta(metodo: DeliveryMethod | null): string {
  switch (metodo?.nome) {
    case 'levantamento_loja':
      return 'Loja';
    case 'estafeta':
      return 'Estafeta';
    case 'transportadora':
      return 'Transportadora';
    default:
      return '—';
  }
}

/** Text of the status chip, from the store's point of view. */
export function textoEstado(encomenda: Order): string {
  if (encomenda.estado === 'pendente') return 'Por confirmar';
  if (aEsperaDeEstafeta(encomenda)) return 'À espera de estafeta';
  return ORDER_STATUS_LABELS[encomenda.estado] ?? encomenda.estado;
}

/** CSS class of the status chip: amber while it waits for someone, red when cancelled. */
export function classeEstado(encomenda: Order): string {
  const estado: OrderStatus = encomenda.estado;
  if (estado === 'pendente' || aEsperaDeEstafeta(encomenda)) return 'chip-espera';
  if (estado === 'cancelada') return 'chip-cancelada';
  if (estado === 'entregue') return 'chip-neutro';
  return 'chip-ativo';
}

/** The three best sellers, most units first (the API sends up to five). */
export function tresMaisVendidos(produtos: BestSeller[]): BestSeller[] {
  return [...produtos].sort((a, b) => b.totalVendido - a.totalVendido).slice(0, 3);
}

/** "14 vendidos", or "1 vendido". */
export function textoVendidos(unidades: number): string {
  return `${unidades} ${unidades === 1 ? 'vendido' : 'vendidos'}`;
}
