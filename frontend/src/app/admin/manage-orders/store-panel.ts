// Pure rules of the store orders panel (docs/design/06-store-orders.png),
// kept out of the component so they can be unit tested.
import { Order } from '../../models';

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
