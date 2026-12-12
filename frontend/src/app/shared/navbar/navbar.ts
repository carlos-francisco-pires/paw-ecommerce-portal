import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../shop/cart';
import { StoreService } from '../../admin/store';

/** A navigation link shown both in the toolbar (desktop) and in the mobile menu. */
export interface NavLink {
  rota: string;
  texto: string;
  icone?: string;
  /** Highlighted call-to-action style (the "Registar" button). */
  destaque?: boolean;
}

/**
 * Builds the navigation links for the current session. Both layouts use this
 * single list, so the desktop toolbar and the mobile menu can never drift apart.
 */
export function construirLinks(estaLogado: boolean, role: string | null): NavLink[] {
  const links: NavLink[] = [
    { rota: '/', texto: 'Home' },
    { rota: '/carrinho', texto: 'Carrinho', icone: 'shopping_cart' },
    { rota: '/comparar', texto: 'Comparar', icone: 'compare_arrows' },
  ];

  if (estaLogado && (role === 'loja' || role === 'admin')) {
    links.push(
      { rota: '/admin/categorias', texto: 'Categorias' },
      { rota: '/admin/produtos', texto: 'Produtos' },
      { rota: '/admin/encomendas', texto: 'Encomendas' },
      { rota: '/admin/entregas', texto: 'Entregas' },
    );
  }

  if (estaLogado) {
    links.push({ rota: '/perfil', texto: 'Perfil', icone: 'account_circle' });
  } else {
    links.push(
      { rota: '/login', texto: 'Entrar' },
      { rota: '/register', texto: 'Registar', destaque: true },
    );
  }

  return links;
}

@Component({
  selector: 'app-navbar',
  standalone: false,
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar implements OnInit, OnDestroy {
  totalItensCarrinho = 0;
  estaLogado = false;
  roleAtual: string | null = null;
  logotipoLoja = '';
  nomeLoja = 'Loja PAW';
  links: NavLink[] = construirLinks(false, null);

  private subscricaoCarrinho!: Subscription;
  private subscricaoLogin!: Subscription;
  private subscricaoRole!: Subscription;

  constructor(
    public authService: AuthService,
    private cart: CartService,
    private storeService: StoreService,
    private router: Router,
    private title: Title,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.subscricaoCarrinho = this.cart.itens$.subscribe((itens) => {
      this.totalItensCarrinho = itens.reduce((soma, item) => soma + item.quantidade, 0);
      this.cdr.detectChanges();
    });

    this.subscricaoLogin = this.authService.loggedIn$.subscribe((estado) => {
      this.estaLogado = estado;
      this.links = construirLinks(this.estaLogado, this.roleAtual);
      this.cdr.detectChanges();
    });

    this.subscricaoRole = this.authService.role$.subscribe((role) => {
      this.roleAtual = role;
      this.links = construirLinks(this.estaLogado, this.roleAtual);
      this.cdr.detectChanges();
    });

    this.storeService.ver().subscribe({
      next: (resposta) => {
        if (resposta) {
          this.logotipoLoja = resposta.logotipo || '';
          this.nomeLoja = resposta.nome || 'Loja PAW';
          // Keep the browser tab in sync with the store name from the settings
          this.title.setTitle(this.nomeLoja);
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Erro ao carregar dados da loja', err),
    });
  }

  ngOnDestroy() {
    this.subscricaoCarrinho.unsubscribe();
    this.subscricaoLogin.unsubscribe();
    this.subscricaoRole.unsubscribe();
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
