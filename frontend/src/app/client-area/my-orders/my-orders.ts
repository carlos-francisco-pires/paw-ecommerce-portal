import { Component, ElementRef, OnInit, computed, signal, viewChild } from '@angular/core';
import { OrderService } from '../../shop/order';
import { NotificationService } from '../../core/notification.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { Order } from '../../models';
import { descricaoOpcoes, numeroCurto } from '../../shop/checkout-steps';
import {
  classeEstado,
  levantamentoNaLoja,
  ordenarEncomendas,
  passosEncomenda,
  resumoEncomendas,
  textoEntrega,
} from './my-orders-view';

@Component({
  selector: 'app-my-orders',
  standalone: false,
  styleUrl: './my-orders.css',
  templateUrl: './my-orders.html',
})
export class MyOrders implements OnInit {
  readonly encomendas = signal<Order[]>([]);
  readonly carregando = signal(true);
  // Id of the order open in the detail panel (the newest one by default)
  readonly selecionadaId = signal<string | null>(null);

  // Detail panel, scrolled into view on phones where it sits below the list
  private readonly detalhe = viewChild<ElementRef<HTMLElement>>('detalhe');

  readonly resumo = computed(() => resumoEncomendas(this.encomendas()));
  readonly selecionada = computed(() => {
    const lista = this.encomendas();
    return lista.find((e) => e._id === this.selecionadaId()) ?? lista[0] ?? null;
  });
  readonly passos = computed(() => {
    const atual = this.selecionada();
    return atual ? passosEncomenda(atual) : [];
  });

  readonly numeroCurto = numeroCurto;
  readonly descricaoOpcoes = descricaoOpcoes;
  readonly classeEstado = classeEstado;
  readonly textoEntrega = textoEntrega;
  readonly levantamentoNaLoja = levantamentoNaLoja;

  constructor(
    private order: OrderService,
    private notification: NotificationService,
    private confirmDialog: ConfirmDialogService,
  ) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.order.listarMinhas().subscribe({
      next: (resposta) => {
        this.encomendas.set(ordenarEncomendas(resposta));
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar encomendas', err);
        this.carregando.set(false);
      },
    });
  }

  selecionar(encomenda: Order) {
    this.selecionadaId.set(encomenda._id);
    if (window.matchMedia('(max-width: 767px)').matches) {
      this.detalhe()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  podeCancel(encomenda: Order): boolean {
    if (encomenda.estado === 'pendente') {
      return true;
    }

    if (encomenda.estado === 'confirmada') {
      const dezMinutosEmMs = 10 * 60 * 1000;
      const tempoPassado = Date.now() - new Date(encomenda.dataConfirmacao ?? 0).getTime();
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
