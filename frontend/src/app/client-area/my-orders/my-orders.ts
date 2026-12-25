import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { OrderService } from '../../shop/order';
import { NotificationService } from '../../core/notification.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { Order } from '../../models';

@Component({
  selector: 'app-my-orders',
  standalone: false,
  styleUrl: './my-orders.css',
  templateUrl: './my-orders.html',
})
export class MyOrders implements OnInit {
  readonly encomendas = signal<Order[]>([]);
  readonly carregando = signal(true);

  constructor(
    private order: OrderService,
    private notification: NotificationService,
    private confirmDialog: ConfirmDialogService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.order.listarMinhas().subscribe({
      next: (resposta) => {
        this.encomendas.set(resposta);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar encomendas', err);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
    });
  }

  podeCancel(encomenda: Order): boolean {
    if (encomenda.estado === 'pendente') {
      return true;
    }

    if (encomenda.estado === 'confirmada') {
      const dezMinutosEmMs = 10 * 60 * 1000;
      const tempoPassado = Date.now() - new Date(encomenda.dataConfirmacao).getTime();
      return tempoPassado <= dezMinutosEmMs;
    }

    return false;
  }

  cancelar(id: string) {
    this.confirmDialog
      .ask({
        title: 'Cancelar encomenda',
        message:
          'Tens a certeza que queres cancelar esta encomenda? Esta ação não pode ser desfeita.',
        confirmText: 'Cancelar encomenda',
        cancelText: 'Voltar',
      })
      .subscribe((confirmado) => {
        if (!confirmado) return;

        this.order.cancelar(id).subscribe({
          next: () => {
            this.notification.success('Encomenda cancelada');
            this.carregar();
          },
          error: (err) => {
            this.notification.error(err.error?.message || 'Não foi possível cancelar');
          },
        });
      });
  }
}
