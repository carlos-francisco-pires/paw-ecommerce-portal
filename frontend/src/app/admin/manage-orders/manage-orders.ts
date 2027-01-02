import { Component, OnInit, computed, signal } from '@angular/core';
import { OrderService } from '../../shop/order';
import { DashboardService } from '../../shared/dashboard';
import { NotificationService } from '../../core/notification.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { BestSeller, LowStockProduct, Order } from '../../models';
import {
  FILTROS,
  FiltroEstado,
  ProximaAcao,
  classeEstado,
  contarEncomendas,
  contarPorFiltro,
  entregaCurta,
  filtrarEncomendas,
  filtroInicial,
  nomeCliente,
  numeroEncomenda,
  proximaAcao,
  resumoItens,
  textoEstado,
  textoVendidos,
  tresMaisVendidos,
} from './store-panel';

// Feedback shown after each next-step button
const MENSAGENS_SUCESSO: Record<ProximaAcao['estado'], string> = {
  confirmada: 'Encomenda confirmada',
  em_preparacao: 'Encomenda em preparação',
  entregue: 'Encomenda entregue',
};

/** Store orders panel (docs/design/06-store-orders.png): the store's start screen. */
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
  readonly maisVendidos = signal<BestSeller[]>([]);

  readonly filtros = FILTROS;
  readonly filtro = signal<FiltroEstado>('todas');
  // Rows changed in this visit: they keep their place in the chip and show the time of the change
  readonly alteradas = signal<Record<string, string>>({});
  // Order whose action is being sent, so its button cannot be clicked twice
  readonly emCurso = signal<string | null>(null);

  // Counters at the top of the panel, always in step with the table
  readonly contadores = computed(() => contarEncomendas(this.encomendas()));
  readonly contagemFiltros = computed(() => contarPorFiltro(this.encomendas()));
  readonly visiveis = computed(() =>
    filtrarEncomendas(this.encomendas(), this.filtro(), new Set(Object.keys(this.alteradas()))),
  );

  readonly colunas = ['numero', 'cliente', 'data', 'total', 'entrega', 'estado', 'acao'];

  // Pure helpers used by the template
  readonly numeroEncomenda = numeroEncomenda;
  readonly nomeCliente = nomeCliente;
  readonly resumoItens = resumoItens;
  readonly entregaCurta = entregaCurta;
  readonly textoEstado = textoEstado;
  readonly classeEstado = classeEstado;
  readonly proximaAcao = proximaAcao;
  readonly textoVendidos = textoVendidos;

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

  // The first load picks the chip; later reloads keep the one the user chose
  carregar(escolherFiltro = true) {
    this.carregando.set(true);
    this.order.listarTodas().subscribe({
      next: (resposta) => {
        this.encomendas.set(resposta);
        if (escolherFiltro) this.filtro.set(filtroInicial(resposta));
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar encomendas', err);
        this.carregando.set(false);
      },
    });
  }

  // Low-stock products and best sellers come from the store dashboard endpoint
  carregarResumo() {
    this.dashboard.verLoja().subscribe({
      next: (resposta) => {
        this.stockBaixo.set(resposta.stockBaixo ?? []);
        this.maisVendidos.set(tresMaisVendidos(resposta.produtosMaisVendidos ?? []));
      },
      error: (err) => console.error('Erro ao carregar o resumo da loja', err),
    });
  }

  escolherFiltro(valor: FiltroEstado | null | undefined) {
    // The selected chip is not selectable again (see the template), so no value means no change
    if (!valor) return;
    this.alteradas.set({});
    this.filtro.set(valor);
  }

  executar(encomenda: Order, acao: ProximaAcao) {
    if (acao.estado !== 'entregue') {
      this.enviar(encomenda, acao);
      return;
    }

    // Delivering cannot be undone, so it asks first
    this.confirmDialog
      .ask({
        title: 'Marcar como entregue',
        message: `Confirmas que o cliente levantou a encomenda ${numeroEncomenda(encomenda._id)} na loja? Esta ação não pode ser desfeita.`,
        confirmText: 'Marcar como entregue',
        cancelText: 'Voltar',
      })
      .subscribe((confirmado) => {
        if (confirmado) this.enviar(encomenda, acao);
      });
  }

  private enviar(encomenda: Order, acao: ProximaAcao) {
    this.emCurso.set(encomenda._id);
    this.order.atualizarEstado(encomenda._id, acao.estado).subscribe({
      next: (atualizada) => {
        this.emCurso.set(null);
        this.notification.success(MENSAGENS_SUCESSO[acao.estado]);
        this.alteradas.update((alteradas) => ({
          ...alteradas,
          [atualizada._id]: atualizada.updatedAt ?? new Date().toISOString(),
        }));
        this.atualizarLinha(atualizada);
      },
      error: (err) => {
        this.emCurso.set(null);
        this.notification.error(err.error?.message || 'Erro ao atualizar a encomenda');
        // Someone else may have changed it: show the current state
        if (err.status === 409) this.carregar(false);
      },
    });
  }

  // Replace only the changed row; a new array makes mat-table render it again
  private atualizarLinha(atualizada: Order) {
    this.encomendas.update((encomendas) =>
      encomendas.map((encomenda) => (encomenda._id === atualizada._id ? atualizada : encomenda)),
    );
  }
}
