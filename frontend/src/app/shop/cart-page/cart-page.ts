import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { CartService, ItemCarrinho, mensagemLimiteStock } from '../cart';
import { NotificationService } from '../../core/notification.service';
import { descricaoOpcoes } from '../checkout-steps';

/** Lines of the cart, shown in the first step of the checkout flow. */
@Component({
  selector: 'app-cart-page',
  standalone: false,
  styleUrl: './cart-page.css',
  templateUrl: './cart-page.html',
})
export class CartPage implements OnInit, OnDestroy {
  readonly itens = signal<ItemCarrinho[]>([]);
  readonly descricaoOpcoes = descricaoOpcoes;
  private subscricao!: Subscription;

  constructor(
    private cart: CartService,
    private notification: NotificationService,
  ) {}

  ngOnInit() {
    this.subscricao = this.cart.itens$.subscribe((itensAtualizados) => {
      this.itens.set(itensAtualizados);
    });
  }

  ngOnDestroy() {
    this.subscricao.unsubscribe();
  }

  /** Removes the line at once and offers "Desfazer" for a few seconds. */
  remover(item: ItemCarrinho) {
    const removida = this.cart.remover(item.chave);
    if (!removida) {
      return;
    }
    this.notification.successWithAction(`"${item.nome}" removido do carrinho`, 'Desfazer', () =>
      this.cart.restaurar(removida),
    );
  }

  // The + button is disabled at the stock limit; the message covers a stale
  // limit (for example another tab changed the cart)
  aumentar(item: ItemCarrinho) {
    if (!this.cart.atualizarQuantidade(item.chave, item.quantidade + 1)) {
      this.notification.error(mensagemLimiteStock(item.nome, item.stock ?? 0));
    }
  }

  // True when the line already has all the units that are in stock
  noLimite(item: ItemCarrinho): boolean {
    return item.quantidade >= this.cart.maximoDaLinha(item.chave);
  }

  diminuir(item: ItemCarrinho) {
    if (item.quantidade > 1) {
      this.cart.atualizarQuantidade(item.chave, item.quantidade - 1);
    }
  }
}
