import { Component, OnInit, computed, signal } from '@angular/core';
import { OrderService } from '../../shop/order';
import { DashboardService } from '../../shared/dashboard';
import { NotificationService } from '../../core/notification.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { LowStockProduct, Order } from '../../models';
import { contarEncomendas } from './store-panel';

@Component({
  selector: 'app-manage-orders',
  standalone: false,
  styleUrl: './manage-orders.css',
  templateUrl: './manage-orders.html',
})
export class ManageOrders implements OnInit {
  readonly encomendas = signal<Order[]>([]);
  readonly carregando = signal(true);
  readonly stockBaixo = signal<LowStockProduct[]>([]);

  // Counters at the top of the panel, always in step with the table
  readonly contadores = computed(() => contarEncomendas(this.encomendas()));

  constructor(
    private order: OrderService,
    private dashboard: DashboardService,
    private notification: NotificationService,
    private confirmDialog: ConfirmDialogService,
  ) {}

  ngOnInit() {
    this.carregar();
    this.carregarResumo();
  }

  // Low-stock products come from the store dashboard endpoint
  carregarResumo() {
    this.dashboard.verLoja().subscribe({
      next: (resposta) => this.stockBaixo.set(resposta.stockBaixo ?? []),
      error: (err) => console.error('Erro ao carregar o resumo da loja', err),
    });
  }

  carregar() {
    this.carregando.set(true);
    this.order.listarTodas().subscribe({
      next: (resposta) => {
        this.encomendas.set(resposta);
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar encomendas', err);
        this.carregando.set(false);
      },
    });
  }

  confirmar(id: string) {
    this.order.confirmar(id).subscribe({
      next: () => {
        this.notification.success('Encomenda confirmada');
        this.carregar();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Erro ao confirmar encomenda');
      },
    });
  }

  // The buttons mirror the transitions the API allows for Store Staff
  podeIniciarPreparacao(encomenda: Order): boolean {
    return encomenda.estado === 'confirmada';
  }

  podeMarcarEntregue(encomenda: Order): boolean {
    return (
      encomenda.estado === 'em_preparacao' &&
      encomenda.metodoEntrega?.nome === 'levantamento_loja'
    );
  }

  iniciarPreparacao(encomenda: Order) {
    this.order.atualizarEstado(encomenda._id, 'em_preparacao').subscribe({
      next: (atualizada) => {
        this.notification.success('Encomenda em preparação');
        this.atualizarLinha(atualizada);
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Erro ao iniciar a preparação');
      },
    });
  }

  marcarEntregue(encomenda: Order) {
    this.confirmDialog
      .ask({
        title: 'Marcar como entregue',
        message: `Confirmas que o cliente levantou a encomenda #${encomenda._id.slice(-6)} na loja? Esta ação não pode ser desfeita.`,
        confirmText: 'Marcar como entregue',
        cancelText: 'Voltar',
      })
      .subscribe((confirmado) => {
        if (!confirmado) return;

        this.order.atualizarEstado(encomenda._id, 'entregue').subscribe({
          next: (atualizada) => {
            this.notification.success('Encomenda entregue');
            this.atualizarLinha(atualizada);
          },
          error: (err) => {
            this.notification.error(err.error?.message || 'Erro ao marcar como entregue');
          },
        });
      });
  }

  // Replace only the changed row; a new array makes mat-table render it again
  private atualizarLinha(atualizada: Order) {
    this.encomendas.update((encomendas) =>
      encomendas.map((encomenda) => (encomenda._id === atualizada._id ? atualizada : encomenda)),
    );
  }
}
