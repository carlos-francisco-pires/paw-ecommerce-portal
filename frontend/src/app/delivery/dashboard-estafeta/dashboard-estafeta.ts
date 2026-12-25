import { Component, OnInit, signal } from '@angular/core';
import { DashboardService } from '../../shared/dashboard';

@Component({
  selector: 'app-dashboard-estafeta',
  standalone: false,
  styleUrl: './dashboard-estafeta.css',
  templateUrl: './dashboard-estafeta.html',
})
export class DashboardEstafeta implements OnInit {
  readonly numEntregas = signal(0);
  readonly valorAReceber = signal(0);
  readonly carregando = signal(true);

  constructor(private dashboardService: DashboardService) {}

  ngOnInit() {
    this.dashboardService.verEstafeta().subscribe({
      next: (resposta) => {
        this.numEntregas.set(resposta.numEntregas);
        this.valorAReceber.set(resposta.valorAReceber);
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar dashboard', err);
        this.carregando.set(false);
      },
    });
  }
}
