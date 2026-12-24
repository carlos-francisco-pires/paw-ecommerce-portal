import { MongoDocument } from './common';
import { DeliveryMethod } from './delivery-method';
import { Product } from './product';
import { UserSummary } from './user';

export type OrderStatus =
  | 'pendente'
  | 'confirmada'
  | 'em_preparacao'
  | 'em_entrega'
  | 'entregue'
  | 'cancelada';

export interface ChosenOption {
  nome: string;
  valorEscolhido: string;
}

export interface OrderItem {
  // Populated by the order lists; null if the product was deleted later
  produto: Product | null;
  quantidade: number;
  configuracaoEscolhida?: ChosenOption[];
  precoUnitario: number;
}

export interface Order extends MongoDocument {
  // Populated (name and email) in the staff and courier lists; an id elsewhere
  cliente: UserSummary | string;
  itens: OrderItem[];
  total: number;
  metodoEntrega: DeliveryMethod | null;
  custoEntrega: number;
  estado: OrderStatus;
  estafeta?: UserSummary | string | null;
  dataConfirmacao?: string | null;
}

// Body sent to POST /api/orders (the server calculates prices and totals)
export interface OrderInput {
  itens: {
    produto: string;
    quantidade: number;
    configuracaoEscolhida: ChosenOption[];
  }[];
  metodoEntrega: string;
}
