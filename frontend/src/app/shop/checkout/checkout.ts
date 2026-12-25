import { Component, OnInit, OnDestroy, ChangeDetectorRef, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { CartService, ItemCarrinho } from '../cart';
import { OrderService } from '../order';
import { DeliveryService } from '../delivery';
import { DeliveryMethod } from '../../models';

@Component({
  selector: 'app-checkout',
  standalone: false,
  styleUrl: './checkout.css',
  templateUrl: './checkout.html',
})
export class Checkout implements OnInit, OnDestroy {
  readonly itens = signal<ItemCarrinho[]>([]);
  readonly metodosEntrega = signal<DeliveryMethod[]>([]);
  readonly erro = signal('');
  // Short order number shown after a successful order (same format as My Orders).
  readonly numeroEncomenda = signal<string | null>(null);
  private subscricao!: Subscription;

  checkoutForm = new FormGroup({
    metodoEntrega: new FormControl('', [Validators.required]),
  });

  constructor(
    private cart: CartService,
    private order: OrderService,
    private delivery: DeliveryService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.subscricao = this.cart.itens$.subscribe((itensAtualizados) => {
      this.itens.set(itensAtualizados);
      this.cdr.detectChanges();
    });

    this.delivery.listarMetodos().subscribe({
      next: (resposta) => {
        console.log('Métodos de entrega recebidos:', resposta);
        // The API refuses orders with an inactive method, so do not offer them
        this.metodosEntrega.set(resposta.filter((m) => m.ativo !== false));
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar métodos de entrega', err);
      },
    });
  }

  ngOnDestroy() {
    this.subscricao.unsubscribe();
  }

  getTotalProdutos(): number {
    return this.cart.getTotal();
  }

  getCustoEntrega(): number {
    const idEscolhido = this.checkoutForm.value.metodoEntrega;
    const metodo = this.metodosEntrega().find((m) => m._id === idEscolhido);
    return metodo ? metodo.custo : 0;
  }

  finalizarCompra() {
    if (this.checkoutForm.invalid || this.itens().length === 0) {
      return;
    }

    const dados = {
      itens: this.itens().map((item) => ({
        produtoId: item.produtoId,
        quantidade: item.quantidade,
        configuracaoEscolhida: item.configuracaoEscolhida,
      })),
      metodoEntrega: this.checkoutForm.value.metodoEntrega,
    };

    this.order.criar(dados).subscribe({
      next: (encomenda) => {
        // Set the confirmation before emptying the cart, so the page shows it
        // instead of the "empty cart" message.
        this.erro.set('');
        this.numeroEncomenda.set(String(encomenda._id).slice(-6));
        this.cart.limpar();
        this.cdr.detectChanges();
      },
      error: (err) => {
        // The cart is kept, so the customer can fix the problem and try again.
        this.erro.set(err.error?.message || 'Erro ao criar a encomenda');
        this.cdr.detectChanges();
      },
    });
  }
}
