import { MongoDocument } from './common';

export interface Store extends MongoDocument {
  nome: string;
  logotipo?: string;
  horarioFuncionamento?: string;
}
