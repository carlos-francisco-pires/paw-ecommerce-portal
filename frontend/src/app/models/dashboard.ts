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

export interface StoreDashboard {
  numEncomendas: number;
  produtosMaisVendidos: BestSeller[];
}

export interface CustomerDashboard {
  numEncomendas: number;
  produtosMaisComprados: MostBought[];
}

export interface CourierDashboard {
  numEntregas: number;
  valorAReceber: number;
}
