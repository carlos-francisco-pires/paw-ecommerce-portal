import { Component, OnInit, signal } from '@angular/core';
import { DashboardService } from '../../shared/dashboard';
import { BestSeller } from '../../models';

@Component({
  selector: 'app-dashboard-loja',
  standalone: false,
  styleUrl: './dashboard-loja.css',
  templateUrl: './dashboard-loja.html',
})
export class DashboardLoja implements OnInit {
  readonly numEncomendas = signal(0);
  readonly produtosMaisVendidos = signal<BestSeller[]>([]);
  readonly carregando = signal(true);

  constructor(private dashboardService: DashboardService) {}

  ngOnInit() {
    this.dashboardService.verLoja().subscribe({
      next: (resposta) => {
        this.numEncomendas.set(resposta.numEncomendas);
        this.produtosMaisVendidos.set(resposta.produtosMaisVendidos);
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar dashboard', err);
        this.carregando.set(false);
      },
    });
  }
}
