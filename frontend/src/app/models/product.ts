import { Category } from './category';
import { MongoDocument } from './common';

export interface ProductOptionValue {
  nome: string;
  precoExtra?: number;
}

export interface ProductOption {
  nome: string;
  valores: ProductOptionValue[];
}

// One row of the "Ficha técnica" table (e.g. Processador: 8 núcleos)
export interface ProductSpec {
  nome: string;
  valor: string;
}

export interface Product extends MongoDocument {
  ean: string;
  nome: string;
  descricao: string;
  // The product lists and the product page populate the category
  categoria: Category | null;
  preco: number;
  stock: number;
  imagemDestaque?: string;
  imagensAdicionais?: string[];
  configuravel?: boolean;
  opcoesConfiguracao?: ProductOption[];
  especificacoes?: ProductSpec[];
}

// One page of GET /api/products
export interface ProductPage {
  produtos: Product[];
  total: number;
  totalPaginas: number;
  paginaAtual: number;
}

// Filters accepted by GET /api/products
export interface ProductFilters {
  search?: string;
  categoria?: string;
  sort?: string;
  page?: number;
  limit?: number;
}
