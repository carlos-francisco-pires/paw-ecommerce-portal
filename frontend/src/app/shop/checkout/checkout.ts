import { Component, OnDestroy, OnInit, computed, signal, viewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MatStepper } from '@angular/material/stepper';
import { Subscription } from 'rxjs';
import { CartService, ItemCarrinho } from '../cart';
import { OrderService } from '../order';
import { DeliveryService } from '../delivery';
import { AuthService } from '../../core/auth.service';
import { DeliveryMethod, Order } from '../../models';
import { UserService } from '../../admin/user';
import {
  PASSO_CARRINHO,
  PASSO_CONFIRMAR,
  PASSO_ENTREGA,
  OpcaoEntrega,
  descricaoOpcoes,
  numeroCurto,
  opcoesEntrega,
  proximosPassos,
  resumoCheckout,
} from '../checkout-steps';

/**
 * Cart and checkout as one flow (docs/design/03-cart-checkout.png):
 * Carrinho → Entrega → Confirmar in a linear mat-stepper, with the summary
 * on every step. /carrinho opens the first step and /checkout (login
 * required) the delivery step. The choices live in this component, so going
 * back and forward keeps them.
 */
@Component({
  selector: 'app-checkout',
  standalone: false,
  styleUrl: './checkout.css',
  templateUrl: './checkout.html',
})
export class Checkout implements OnInit, OnDestroy {
  readonly passoCarrinho = PASSO_CARRINHO;
  readonly passoEntrega = PASSO_ENTREGA;
  readonly passoConfirmar = PASSO_CONFIRMAR;

  readonly itens = signal<ItemCarrinho[]>([]);
  readonly metodosEntrega = signal<DeliveryMethod[]>([]);
  readonly metodoEscolhidoId = signal<string | null>(null);
  readonly erro = signal('');
  readonly aEnviar = signal(false);
  // The order created by the API; once set, the confirmation replaces the steps
  readonly encomenda = signal<Order | null>(null);
  // Delivery chosen for that order, kept because the cart and choices reset
  readonly entregaConfirmada = signal<OpcaoEntrega | null>(null);
  readonly proximosPassos = computed(() => proximosPassos(!!this.entregaConfirmada()?.aoDomicilio));
  readonly numeroCurto = numeroCurto;
  readonly passoAtual = signal(PASSO_CARRINHO);

  readonly autenticado = signal(false);
  // Saved address from the profile, shown with home delivery methods
  readonly morada = signal<string | null>(null);
  readonly opcoesEntrega = computed(() => opcoesEntrega(this.metodosEntrega()));
  readonly opcaoEscolhida = computed(
    () => this.opcoesEntrega().find((opcao) => opcao.id === this.metodoEscolhidoId()) ?? null,
  );
  readonly descricaoOpcoes = descricaoOpcoes;
  readonly metodoEscolhido = computed(
    () => this.metodosEntrega().find((m) => m._id === this.metodoEscolhidoId()) ?? null,
  );
  readonly resumo = computed(() => resumoCheckout(this.itens(), this.metodoEscolhido()));

  // Step 1 is done once there is something to buy and the customer is signed in
  readonly carrinhoPronto = computed(() => this.itens().length > 0 && this.autenticado());
  readonly entregaPronta = computed(() => this.metodoEscolhido() !== null);

  private readonly passos = viewChild(MatStepper);
  private subscricao!: Subscription;

  constructor(
    private cart: CartService,
    private order: OrderService,
    private delivery: DeliveryService,
    private auth: AuthService,
    private users: UserService,
    private router: Router,
    route: ActivatedRoute,
  ) {
    // /checkout starts on the delivery step. The stepper is bound to
    // passoAtual, so it reopens on the same step if it is rebuilt (for
    // example when the last line is removed and then put back with undo).
    this.passoAtual.set(route.snapshot.data['passo'] ?? PASSO_CARRINHO);
  }

  ngOnInit() {
    this.autenticado.set(this.auth.isLoggedIn());

    this.subscricao = this.cart.itens$.subscribe((itensAtualizados) => {
      this.itens.set(itensAtualizados);
    });

    this.delivery.listarMetodos().subscribe({
      // The API refuses orders with an inactive method, so do not offer them
      next: (resposta) => this.metodosEntrega.set(resposta.filter((m) => m.ativo !== false)),
      error: (err) => console.error('Erro ao carregar métodos de entrega', err),
    });

    if (this.autenticado()) {
      this.users.verMeu().subscribe({
        next: (utilizador) => this.morada.set(utilizador?.morada || null),
        error: (err) => console.error('Erro ao carregar a morada', err),
      });
    }
  }

  ngOnDestroy() {
    this.subscricao.unsubscribe();
  }

  /** Main action of the summary: what it does depends on the step. */
  avancar() {
    const passo = this.passoAtual();
    if (passo === PASSO_CARRINHO) {
      if (!this.autenticado()) {
        // The login page sends the customer back to the delivery step
        this.router.navigate(['/login'], { queryParams: { returnUrl: '/checkout' } });
        return;
      }
      this.passos()?.next();
    } else if (passo === PASSO_ENTREGA) {
      this.passos()?.next();
    } else {
      this.finalizarCompra();
    }
  }

  voltar() {
    this.passos()?.previous();
  }

  finalizarCompra() {
    const metodo = this.metodoEscolhido();
    if (!metodo || this.itens().length === 0 || this.aEnviar()) {
      return;
    }

    this.aEnviar.set(true);
    this.order
      .criar({
        itens: this.itens().map((item) => ({
          produtoId: item.produtoId,
          quantidade: item.quantidade,
          configuracaoEscolhida: item.configuracaoEscolhida,
        })),
        metodoEntrega: metodo._id,
      })
      .subscribe({
        next: (encomenda) => {
          // Set the confirmation before emptying the cart, so the page shows it
          // instead of the "empty cart" message.
          this.erro.set('');
          this.aEnviar.set(false);
          this.entregaConfirmada.set(this.opcaoEscolhida());
          this.encomenda.set(encomenda);
          this.cart.limpar();
          window.scrollTo({ top: 0 });
        },
        error: (err) => {
          // The cart is kept, so the customer can fix the problem and try again.
          this.aEnviar.set(false);
          this.erro.set(err.error?.message || 'Erro ao criar a encomenda');
        },
      });
  }
}
