import { Component, OnInit, OnDestroy, ChangeDetectorRef, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { CartService, ItemCarrinho, mensagemLimiteStock } from '../cart';
import { Router } from '@angular/router';
import { NotificationService } from '../../core/notification.service';

@Component({
  selector: 'app-cart-page',
  standalone: false,
  styleUrl: './cart-page.css',
  templateUrl: './cart-page.html',
})
export class CartPage implements OnInit, OnDestroy {
  readonly itens = signal<ItemCarrinho[]>([]);
  private subscricao!: Subscription;

  constructor(
    private cart: CartService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private notification: NotificationService,
  ) {}

  ngOnInit() {
    this.subscricao = this.cart.itens$.subscribe((itensAtualizados) => {
      this.itens.set(itensAtualizados);
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy() {
    this.subscricao.unsubscribe();
  }

  getTotal(): number {
    return this.cart.getTotal();
  }

  remover(chave: string) {
    this.cart.remover(chave);
  }

  aumentar(item: ItemCarrinho) {
    if (!this.cart.atualizarQuantidade(item.chave, item.quantidade + 1)) {
      this.notification.error(mensagemLimiteStock(item.nome, item.stock));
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
