import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { DashboardService } from '../../shared/dashboard';
import { MostBought } from '../../models';

@Component({
  selector: 'app-dashboard-cliente',
  standalone: false,
  styleUrl: './dashboard-cliente.css',
  templateUrl: './dashboard-cliente.html',
})
export class DashboardCliente implements OnInit {
  readonly numEncomendas = signal(0);
  readonly produtosMaisComprados = signal<MostBought[]>([]);
  readonly carregando = signal(true);

  constructor(
    private dashboardService: DashboardService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.dashboardService.verCliente().subscribe({
      next: (resposta) => {
        this.numEncomendas.set(resposta.numEncomendas);
        this.produtosMaisComprados.set(resposta.produtosMaisComprados);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar dashboard', err);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
    });
  }
}
