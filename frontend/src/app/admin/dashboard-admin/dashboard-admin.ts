import { Component, OnInit, signal } from '@angular/core';
import { DashboardService } from '../../shared/dashboard';

@Component({
  selector: 'app-dashboard-admin',
  standalone: false,
  styleUrl: './dashboard-admin.css',
  templateUrl: './dashboard-admin.html',
})
export class DashboardAdmin implements OnInit {
  readonly numUtilizadores = signal(0);
  readonly totalEncomendas = signal(0);
  readonly carregando = signal(true);

  constructor(private dashboardService: DashboardService) {}

  ngOnInit() {
    this.dashboardService.verAdmin().subscribe({
      next: (resposta) => {
        this.numUtilizadores.set(resposta.numUtilizadores);
        this.totalEncomendas.set(resposta.totalEncomendas);
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar dashboard', err);
        this.carregando.set(false);
      },
    });
  }
}
