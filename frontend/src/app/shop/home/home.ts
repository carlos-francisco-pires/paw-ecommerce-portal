import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../product';
import { CategoryService } from '../../admin/category';
import { ComparisonService } from '../comparison';
import { CartService, mensagemLimiteStock } from '../cart';
import { AcaoPrincipal, EstadoStock, TEXTO_ACAO, acaoPrincipal, estadoStock } from '../catalogue';
import { NotificationService } from '../../core/notification.service';
import { Category, Product } from '../../models';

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

  readonly produtos = signal<Product[]>([]);
  readonly categorias = signal<Category[]>([]);
  readonly carregando = signal(true);

  private readonly comparison = inject(ComparisonService);
  /** Products ticked for comparison (also shown in the header link). */
  readonly aComparar = toSignal(this.comparison.produtos$, { initialValue: [] });
  readonly idsAComparar = computed(() => new Set(this.aComparar().map((p) => p._id)));

  search = '';
  categoriaSelecionada = '';
  sort = '';

  readonly paginaAtual = signal(1);
  readonly totalPaginas = signal(1);
  readonly total = signal(0);
  limite = 6;

  constructor(
    private product: ProductService,
    private categoryService: CategoryService,
    private notification: NotificationService,
  ) {}

  ngOnInit() {
    this.carregarCategorias();

    // The search field of the header opens this page with ?pesquisa=<text>
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.search = params.get('pesquisa') ?? '';
      this.aoMudarFiltros();
    });
  }

  carregarCategorias() {
    this.categoryService.listar().subscribe({
      next: (resposta) => {
        this.categorias.set(resposta);
      },
      error: (err) => console.error('Erro ao carregar categorias', err),
    });
  }

  carregarProdutos() {
    this.carregando.set(true);

    this.product
      .listar({
        search: this.search || undefined,
        categoria: this.categoriaSelecionada || undefined,
        sort: this.sort || undefined,
        page: this.paginaAtual(),
        limit: this.limite,
      })
      .subscribe({
        next: (resposta) => {
          this.produtos.set(resposta.produtos);
          this.totalPaginas.set(resposta.totalPaginas);
          this.total.set(resposta.total);
          this.carregando.set(false);
        },
        error: (err) => {
          console.error('Erro ao carregar produtos', err);
          this.carregando.set(false);
        },
      });
  }

  aoMudarFiltros() {
    this.paginaAtual.set(1);
    this.carregarProdutos();
  }

  irParaPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas()) {
      this.paginaAtual.set(pagina);
      this.carregarProdutos();
    }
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
