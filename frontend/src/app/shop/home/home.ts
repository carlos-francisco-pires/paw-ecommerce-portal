import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../product';
import { CategoryService } from '../../admin/category';
import { ComparisonService } from '../comparison';
import { CartService, mensagemLimiteStock } from '../cart';
import { DeliveryService } from '../delivery';
import {
  AcaoPrincipal,
  CustoEntrega,
  EstadoStock,
  LIMITE_CATALOGO,
  TEXTO_ACAO,
  acaoPrincipal,
  contarPorCategoria,
  custosEntrega,
  estadoStock,
} from '../catalogue';
import { NotificationService } from '../../core/notification.service';
import { Category, Product } from '../../models';

/**
 * Catalogue (docs/design/01-catalogue.png). It loads every product that
 * matches the search of the header once, then filters and counts them here,
 * so the chips and filters update the list without another request.
 */
@Component({
  selector: 'app-home',
  standalone: false,
  styleUrl: './home.css',
  templateUrl: './home.html',
})
export class Home implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly cart = inject(CartService);
  private readonly product = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly deliveryService = inject(DeliveryService);
  private readonly notification = inject(NotificationService);
  private readonly comparison = inject(ComparisonService);

  /** Products that match the search (before the category filter). */
  readonly todos = signal<Product[]>([]);
  readonly categorias = signal<Category[]>([]);
  readonly entregas = signal<CustoEntrega[]>([]);
  readonly carregando = signal(true);

  readonly pesquisa = signal('');
  /** Selected category id; empty means all. */
  readonly categoria = signal('');
  sort = '';

  /** Products ticked for comparison (also shown in the header link). */
  readonly aComparar = toSignal(this.comparison.produtos$, { initialValue: [] });
  readonly idsAComparar = computed(() => new Set(this.aComparar().map((p) => p._id)));

  readonly contagens = computed(() => contarPorCategoria(this.todos()));

  readonly produtos = computed(() => {
    const categoria = this.categoria();
    return categoria
      ? this.todos().filter((produto) => produto.categoria?._id === categoria)
      : this.todos();
  });

  ngOnInit() {
    this.carregarCategorias();
    this.carregarEntregas();

    // The search field of the header opens this page with ?pesquisa=<text>
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.pesquisa.set(params.get('pesquisa') ?? '');
      this.carregarProdutos();
    });
  }

  carregarCategorias() {
    this.categoryService.listar().subscribe({
      next: (resposta) => this.categorias.set(resposta),
      error: (err) => console.error('Erro ao carregar categorias', err),
    });
  }

  carregarEntregas() {
    this.deliveryService.listarMetodos().subscribe({
      next: (metodos) => this.entregas.set(custosEntrega(metodos)),
      error: (err) => console.error('Erro ao carregar métodos de entrega', err),
    });
  }

  carregarProdutos() {
    this.carregando.set(true);

    this.product
      .listar({
        search: this.pesquisa() || undefined,
        sort: this.sort || undefined,
        limit: LIMITE_CATALOGO,
      })
      .subscribe({
        next: (resposta) => {
          this.todos.set(resposta.produtos);
          this.carregando.set(false);
        },
        error: (err) => {
          console.error('Erro ao carregar produtos', err);
          this.carregando.set(false);
        },
      });
  }

  escolherCategoria(id: string) {
    this.categoria.set(id);
  }

  contagem(id: string): number {
    return this.contagens().get(id) ?? 0;
  }

  estadoStock(produto: Product): EstadoStock {
    return estadoStock(produto.stock);
  }

  acao(produto: Product): AcaoPrincipal {
    return acaoPrincipal(produto);
  }

  textoAcao(produto: Product): string {
    return TEXTO_ACAO[this.acao(produto)];
  }

  /** Row button: simple products go to the cart, configurable ones open their page. */
  aoClicarAcao(produto: Product) {
    const acao = this.acao(produto);
    if (acao === 'escolher') {
      this.router.navigate(['/produtos', produto._id]);
      return;
    }
    if (acao !== 'adicionar') {
      return;
    }

    const adicionou = this.cart.adicionar({
      produtoId: produto._id,
      nome: produto.nome,
      preco: produto.preco,
      quantidade: 1,
      configuracaoEscolhida: [],
      stock: produto.stock,
    });

    if (adicionou) {
      this.notification.success(`"${produto.nome}" adicionado ao carrinho`);
    } else {
      this.notification.error(mensagemLimiteStock(produto.nome, produto.stock));
    }
  }

  /** Compare checkbox: adds or removes the product; a refused add unticks it again. */
  aoMarcarComparar(produto: Product, marcado: boolean, caixa: { checked: boolean }) {
    if (!marcado) {
      this.comparison.remover(produto._id);
      return;
    }

    const resultado = this.comparison.adicionar(produto);
    if (!resultado.sucesso) {
      caixa.checked = false;
      this.notification.error(resultado.mensagem);
    }
  }
}
