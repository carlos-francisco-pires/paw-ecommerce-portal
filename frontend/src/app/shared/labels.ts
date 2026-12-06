import { Pipe, PipeTransform } from '@angular/core';

// Readable labels for the internal values stored in the database.
// Keep every mapping here so the screens never repeat them.

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pendente: 'Pendente',
  confirmada: 'Confirmada',
  em_preparacao: 'Em preparação',
  em_entrega: 'Em entrega',
  entregue: 'Entregue',
  cancelada: 'Cancelada',
};

export const DELIVERY_METHOD_LABELS: Record<string, string> = {
  levantamento_loja: 'Levantamento na loja',
  estafeta: 'Estafeta',
  transportadora: 'Transportadora',
};

const LABELS = {
  orderStatus: ORDER_STATUS_LABELS,
  deliveryMethod: DELIVERY_METHOD_LABELS,
};

export type LabelKind = keyof typeof LABELS;

// Returns the readable label, or the raw value when the mapping does not know it,
// so an unexpected value from the API is still shown instead of an empty space.
export function toLabel(kind: LabelKind, value: string | null | undefined): string {
  if (value === null || value === undefined) {
    return '';
  }
  const labels = LABELS[kind];
  return Object.hasOwn(labels, value) ? labels[value] : value;
}

// Usage: {{ encomenda.estado | label: 'orderStatus' }}
@Pipe({
  name: 'label',
  standalone: false,
})
export class LabelPipe implements PipeTransform {
  transform(value: string | null | undefined, kind: LabelKind): string {
    return toLabel(kind, value);
  }
}
