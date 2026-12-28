import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { ProductService } from '../product';
import { CategoryService } from '../../admin/category';
import { ComparisonService } from '../comparison';
import { StoreService } from '../../admin/store';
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

  readonly produtos = signal<Product[]>([]);
  readonly categorias = signal<Category[]>([]);
  readonly carregando = signal(true);

  search = '';
  categoriaSelecionada = '';
  sort = '';

  readonly paginaAtual = signal(1);
  readonly totalPaginas = signal(1);
  limite = 6;

  // Same default as the navbar until the store settings load
  readonly nomeLoja = signal('Loja PAW');

  constructor(
    public authService: AuthService,
    private product: ProductService,
    private categoryService: CategoryService,
    public comparison: ComparisonService,
    private storeService: StoreService,
    private notification: NotificationService,
  ) {}

  ngOnInit() {
    this.carregarLoja();
    this.carregarCategorias();

    // The search field of the header opens this page with ?pesquisa=<text>
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.search = params.get('pesquisa') ?? '';
      this.aoMudarFiltros();
    });
  }

  carregarLoja() {
    this.storeService.ver().subscribe({
      next: (resposta) => {
        if (resposta?.nome) {
          this.nomeLoja.set(resposta.nome);
        }
      },
      error: (err) => console.error('Erro ao carregar dados da loja', err),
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

  aoComparar(produto: Product, evento: Event) {
    evento.stopPropagation();

    const resultado = this.comparison.adicionar(produto);
    if (resultado.sucesso) {
      this.notification.success(resultado.mensagem);
    } else {
      this.notification.error(resultado.mensagem);
    }
  }
}
