export interface BestSeller {
  nome: string;
  totalVendido: number;
}

export interface MostBought {
  nome: string;
  totalComprado: number;
}

export interface AdminDashboard {
  numUtilizadores: number;
  totalEncomendas: number;
}

// A product with 5 or fewer units, for the store's low-stock warning
export interface LowStockProduct {
  _id: string;
  nome: string;
  stock: number;
}

export interface StoreDashboard {
  numEncomendas: number;
  produtosMaisVendidos: BestSeller[];
  stockBaixo: LowStockProduct[];
}

export interface CustomerDashboard {
  numEncomendas: number;
  produtosMaisComprados: MostBought[];
}

export interface CourierDashboard {
  numEntregas: number;
  valorAReceber: number;
}
