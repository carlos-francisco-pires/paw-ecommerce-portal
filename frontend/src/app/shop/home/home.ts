import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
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
  produtos: Product[] = [];
  categorias: Category[] = [];
  carregando = true;

  search = '';
  categoriaSelecionada = '';
  sort = '';

  paginaAtual = 1;
  totalPaginas = 1;
  limite = 6;

  // Same default as the navbar until the store settings load
  nomeLoja = 'Loja PAW';

  constructor(
    public authService: AuthService,
    private product: ProductService,
    private categoryService: CategoryService,
    public comparison: ComparisonService,
    private storeService: StoreService,
    private notification: NotificationService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.carregarLoja();
    this.carregarCategorias();
    this.carregarProdutos();
  }

  carregarLoja() {
    this.storeService.ver().subscribe({
      next: (resposta) => {
        if (resposta?.nome) {
          this.nomeLoja = resposta.nome;
        }
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Erro ao carregar dados da loja', err),
    });
  }

  carregarCategorias() {
    this.categoryService.listar().subscribe({
      next: (resposta) => {
        this.categorias = resposta;
        this.cdr.detectChanges();
      },
      error: (err) => console.error('Erro ao carregar categorias', err),
    });
  }

  carregarProdutos() {
    this.carregando = true;

    this.product
      .listar({
        search: this.search || undefined,
        categoria: this.categoriaSelecionada || undefined,
        sort: this.sort || undefined,
        page: this.paginaAtual,
        limit: this.limite,
      })
      .subscribe({
        next: (resposta) => {
          this.produtos = resposta.produtos;
          this.totalPaginas = resposta.totalPaginas;
          this.carregando = false;
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error('Erro ao carregar produtos', err);
          this.carregando = false;
          this.cdr.detectChanges();
        },
      });
  }

  aoMudarFiltros() {
    this.paginaAtual = 1;
    this.carregarProdutos();
  }

  irParaPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas) {
      this.paginaAtual = pagina;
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
