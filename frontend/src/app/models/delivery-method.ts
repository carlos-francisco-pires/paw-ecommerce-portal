import { MongoDocument } from './common';

export type DeliveryMethodName = 'levantamento_loja' | 'estafeta' | 'transportadora';

export interface DeliveryMethod extends MongoDocument {
  nome: DeliveryMethodName;
  custo: number;
  ativo?: boolean;
}

// Body sent to create or edit a delivery method
export interface DeliveryMethodInput {
  nome: DeliveryMethodName;
  custo: number;
  ativo?: boolean;
}
