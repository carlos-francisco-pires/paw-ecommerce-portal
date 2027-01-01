import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  signal,
  viewChild,
} from '@angular/core';
import { OrderService } from '../../shop/order';
import { NotificationService } from '../../core/notification.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { Order } from '../../models';
import { descricaoOpcoes, numeroCurto } from '../../shop/checkout-steps';
import {
  classeEstado,
  janelaCancelamento,
  levantamentoNaLoja,
  ordenarEncomendas,
  passosEncomenda,
  resumoEncomendas,
  textoEntrega,
  textoMinutosRestantes,
} from './my-orders-view';

@Component({
  selector: 'app-my-orders',
  standalone: false,
  styleUrl: './my-orders.css',
  templateUrl: './my-orders.html',
})
export class MyOrders implements OnInit, OnDestroy {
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
  // Current time, refreshed every few seconds so the minutes left count down
  // and the cancel button disappears when the deadline passes
  private readonly agora = signal(Date.now());
  private relogio?: ReturnType<typeof setInterval>;
  readonly janela = computed(() => {
    const atual = this.selecionada();
    return atual ? janelaCancelamento(atual, this.agora()) : null;
  });

  readonly passos = computed(() => {
    const atual = this.selecionada();
    return atual ? passosEncomenda(atual) : [];
  });

  readonly numeroCurto = numeroCurto;
  readonly descricaoOpcoes = descricaoOpcoes;
  readonly classeEstado = classeEstado;
  readonly textoEntrega = textoEntrega;
  readonly textoMinutosRestantes = textoMinutosRestantes;
  readonly levantamentoNaLoja = levantamentoNaLoja;

  constructor(
    private order: OrderService,
    private notification: NotificationService,
    private confirmDialog: ConfirmDialogService,
  ) {}

  ngOnInit() {
    this.carregar();
    this.relogio = setInterval(() => this.agora.set(Date.now()), 5000);
  }

  ngOnDestroy() {
    clearInterval(this.relogio);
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
            this.agora.set(Date.now());
            this.carregar();
          },
          error: (err) => {
            this.notification.error(err.error?.message || 'Não foi possível cancelar');
          },
        });
      });
  }
}
