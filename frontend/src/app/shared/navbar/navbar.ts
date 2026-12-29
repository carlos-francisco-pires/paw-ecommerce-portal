import { Component, OnInit, computed, signal, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { Title } from '@angular/platform-browser';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../shop/cart';
import { ComparisonService } from '../../shop/comparison';
import { StoreService } from '../../admin/store';
import { NavLink, linksCliente, textoConta } from '../navigation';

/**
 * Customer header (docs/design/01-catalogue.png): logo, search, the text
 * links of the session, the account menu and the cart with its item count.
 * Below 768 px the links and the account move into a menu.
 */
@Component({
  selector: 'app-navbar',
  standalone: false,
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly totalItensCarrinho = signal(0);
  readonly totalComparar = signal(0);
  readonly estaLogado = signal(false);
  readonly roleAtual = signal<string | null>(null);
  readonly nomeAtual = signal<string | null>(null);
  readonly logotipoLoja = signal('');
  readonly nomeLoja = signal('Loja PAW');

  readonly links = computed<NavLink[]>(() =>
    linksCliente(this.estaLogado(), this.roleAtual(), this.totalComparar()),
  );
  readonly textoConta = computed(() => textoConta(this.nomeAtual()));

  readonly pesquisa = signal('');

  constructor(
    private authService: AuthService,
    private cart: CartService,
    private comparison: ComparisonService,
    private storeService: StoreService,
    private router: Router,
    private title: Title,
  ) {}

  ngOnInit() {
    this.cart.itens$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((itens) => {
      this.totalItensCarrinho.set(itens.reduce((soma, item) => soma + item.quantidade, 0));
    });
    this.comparison.produtos$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((produtos) => this.totalComparar.set(produtos.length));
    this.authService.loggedIn$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((estado) => this.estaLogado.set(estado));
    this.authService.role$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((role) => this.roleAtual.set(role));
    this.authService.nome$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((nome) => this.nomeAtual.set(nome));

    // Keep the search field in step with ?pesquisa= (for example when the
    // catalogue clears the search, or on Back)
    this.router.events
      .pipe(
        filter((evento) => evento instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        const termo = this.router.parseUrl(this.router.url).queryParamMap.get('pesquisa');
        this.pesquisa.set(termo ?? '');
      });

    this.storeService.ver().subscribe({
      next: (resposta) => {
        if (resposta) {
          this.logotipoLoja.set(resposta.logotipo || '');
          this.nomeLoja.set(resposta.nome || 'Loja PAW');
          // Keep the browser tab in sync with the store name from the settings
          this.title.setTitle(this.nomeLoja());
        }
      },
      error: (err) => console.error('Erro ao carregar dados da loja', err),
    });
  }

  /** Opens the catalogue filtered by the text (name or EAN); empty clears the filter. */
  pesquisar() {
    const termo = this.pesquisa().trim();
    this.router.navigate(['/'], { queryParams: { pesquisa: termo || null } });
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
