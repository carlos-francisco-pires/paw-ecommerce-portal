import { Component, OnInit, ElementRef, ViewChild, signal } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatPaginatorIntl, PageEvent } from '@angular/material/paginator';
import { ProductService } from '../../shop/product';
import { CategoryService } from '../category';
import { NotificationService } from '../../core/notification.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { Category, Product, ProductOption } from '../../models';

// Portuguese labels for the paginator (the default ones are in English)
export function paginatorPt(): MatPaginatorIntl {
  const intl = new MatPaginatorIntl();
  intl.itemsPerPageLabel = 'Produtos por página:';
  intl.nextPageLabel = 'Página seguinte';
  intl.previousPageLabel = 'Página anterior';
  intl.firstPageLabel = 'Primeira página';
  intl.lastPageLabel = 'Última página';
  intl.getRangeLabel = (pagina, tamanho, total) => {
    if (total === 0) return `0 de ${total}`;
    const inicio = pagina * tamanho + 1;
    const fim = Math.min((pagina + 1) * tamanho, total);
    return `${inicio} – ${fim} de ${total}`;
  };
  return intl;
}

@Component({
  selector: 'app-manage-products',
  standalone: false,
  styleUrl: './manage-products.css',
  templateUrl: './manage-products.html',
  providers: [{ provide: MatPaginatorIntl, useFactory: paginatorPt }],
})
export class ManageProducts implements OnInit {
  readonly produtos = signal<Product[]>([]);
  readonly categorias = signal<Category[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal('');
  imagemSelecionada: File | null = null;
  imagensAdicionaisSelecionadas: File[] = [];
  readonly opcoesConfiguracao = signal<ProductOption[]>([]);
  readonly produtoEmEdicao = signal<Product | null>(null);

  @ViewChild('inputDestaque') inputDestaque?: ElementRef<HTMLInputElement>;
  @ViewChild('inputAdicionais') inputAdicionais?: ElementRef<HTMLInputElement>;

  // Server-side pagination and search state
  pesquisa = '';
  readonly pagina = signal(1);
  readonly limite = signal(10);
  readonly total = signal(0);

  produtoForm = new FormGroup({
    ean: new FormControl('', [Validators.required]),
    nome: new FormControl('', [Validators.required]),
    descricao: new FormControl('', [Validators.required]),
    categoria: new FormControl('', [Validators.required]),
    preco: new FormControl<number | null>(null, [Validators.required]),
    stock: new FormControl<number | null>(null, [Validators.required]),
    configuravel: new FormControl(false),
  });

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private notification: NotificationService,
    private confirmDialog: ConfirmDialogService,
    private route: ActivatedRoute,
  ) {}

  ngOnInit() {
    this.carregarProdutos();
    this.carregarCategorias();
    this.abrirEdicaoDoLink();
  }

  // /admin/produtos?editar=<id> (e.g. from the low-stock warning) opens that product's edit form
  private abrirEdicaoDoLink() {
    const id = this.route.snapshot.queryParamMap.get('editar');
    if (!id) return;

    this.productService.verUm(id).subscribe({
      next: (produto) => this.editar(produto),
      error: () => this.notification.error('Produto não encontrado'),
    });
  }

  carregarProdutos() {
    this.carregando.set(true);
    this.productService
      .listar({ search: this.pesquisa.trim(), page: this.pagina(), limit: this.limite() })
      .subscribe({
        next: (resposta) => {
          // Deleting the last product of the last page leaves it empty: go back one page
          if (resposta.produtos.length === 0 && this.pagina() > 1 && resposta.total > 0) {
            this.pagina.set(resposta.totalPaginas);
            this.carregarProdutos();
            return;
          }
          this.produtos.set(resposta.produtos);
          this.total.set(resposta.total);
          this.carregando.set(false);
        },
        error: (err) => {
          console.error('Erro ao carregar produtos', err);
          this.carregando.set(false);
        },
      });
  }

  pesquisar() {
    // A new search always starts on the first page
    this.pagina.set(1);
    this.carregarProdutos();
  }

  limparPesquisa() {
    this.pesquisa = '';
    this.pesquisar();
  }

  mudarPagina(evento: PageEvent) {
    // mat-paginator is 0-based, the API is 1-based; the search is kept
    this.pagina.set(evento.pageIndex + 1);
    this.limite.set(evento.pageSize);
    this.carregarProdutos();
  }

  carregarCategorias() {
    this.categoryService.listar().subscribe({
      next: (resposta) => {
        this.categorias.set(resposta);
      },
      error: (err) => {
        console.error('Erro ao carregar categorias', err);
      },
    });
  }

  aoEscolherImagem(evento: Event) {
    const input = evento.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.imagemSelecionada = input.files[0];
    }
  }

  aoEscolherImagensAdicionais(evento: Event) {
    const input = evento.target as HTMLInputElement;
    if (input.files) {
      this.imagensAdicionaisSelecionadas = Array.from(input.files);
    }
  }

  guardar() {
    if (this.produtoForm.invalid) {
      return;
    }

    // Clear a previous upload error before trying again
    this.erro.set('');

    const dados = new FormData();
    dados.append('ean', this.produtoForm.value.ean!);
    dados.append('nome', this.produtoForm.value.nome!);
    dados.append('descricao', this.produtoForm.value.descricao!);
    dados.append('categoria', this.produtoForm.value.categoria!);
    dados.append('preco', String(this.produtoForm.value.preco));
    dados.append('stock', String(this.produtoForm.value.stock));
    dados.append('configuravel', String(this.produtoForm.value.configuravel));

    // When editing, the options are always sent so that removing them is saved
    if (this.produtoForm.value.configuravel || this.produtoEmEdicao()) {
      dados.append('opcoesConfiguracao', JSON.stringify(this.opcoesConfiguracao()));
    }

    // Images are optional: when editing, no new file keeps the current ones
    if (this.imagemSelecionada) {
      dados.append('imagemDestaque', this.imagemSelecionada);
    }

    for (const imagem of this.imagensAdicionaisSelecionadas) {
      dados.append('imagensAdicionais', imagem);
    }

    const pedido = this.produtoEmEdicao()
      ? this.productService.editar(this.produtoEmEdicao()._id, dados)
      : this.productService.criar(dados);
    const mensagemErro = this.produtoEmEdicao()
      ? 'Erro ao editar produto'
      : 'Erro ao criar produto';
    const mensagemSucesso = this.produtoEmEdicao() ? 'Produto atualizado' : 'Produto criado';

    pedido.subscribe({
      next: () => {
        this.notification.success(mensagemSucesso);
        this.cancelarEdicao();
        this.carregarProdutos();
      },
      error: (err) => {
        this.erro.set(err.error?.message || mensagemErro);
      },
    });
  }

  editar(produto: Product) {
    this.limparImagens();
    this.erro.set('');
    this.produtoEmEdicao.set(produto);
    this.opcoesConfiguracao.set(produto.opcoesConfiguracao || []);

    this.produtoForm.patchValue({
      ean: produto.ean,
      nome: produto.nome,
      descricao: produto.descricao,
      categoria: produto.categoria?._id ?? '',
      preco: produto.preco,
      stock: produto.stock,
      configuravel: produto.configuravel,
    });
  }

  cancelarEdicao() {
    this.produtoEmEdicao.set(null);
    this.opcoesConfiguracao.set([]);
    this.produtoForm.reset({ configuravel: false });
    this.limparImagens();
  }

  // Clears the chosen files, including the names shown by the file inputs
  limparImagens() {
    this.imagemSelecionada = null;
    this.imagensAdicionaisSelecionadas = [];
    if (this.inputDestaque) this.inputDestaque.nativeElement.value = '';
    if (this.inputAdicionais) this.inputAdicionais.nativeElement.value = '';
  }

  apagar(produto: Product) {
    this.confirmDialog
      .ask({
        title: 'Apagar produto',
        message: `Tens a certeza que queres apagar "${produto.nome}"? Esta ação não pode ser desfeita.`,
        confirmText: 'Apagar',
      })
      .subscribe((confirmado) => {
        if (!confirmado) return;

        this.productService.apagar(produto._id).subscribe({
          next: () => {
            this.notification.success('Produto apagado');
            this.carregarProdutos();
          },
          error: (err) => {
            this.notification.error(err.error?.message || 'Erro ao apagar produto');
          },
        });
      });
  }

  // The options are replaced with new arrays so the signal notifies the view
  adicionarOpcao() {
    this.opcoesConfiguracao.update((opcoes) => [...opcoes, { nome: '', valores: [] }]);
  }

  removerOpcao(index: number) {
    this.opcoesConfiguracao.update((opcoes) => opcoes.filter((_, i) => i !== index));
  }

  adicionarValor(indexOpcao: number) {
    this.opcoesConfiguracao.update((opcoes) =>
      opcoes.map((opcao, i) =>
        i === indexOpcao
          ? { ...opcao, valores: [...opcao.valores, { nome: '', precoExtra: 0 }] }
          : opcao,
      ),
    );
  }

  removerValor(indexOpcao: number, indexValor: number) {
    this.opcoesConfiguracao.update((opcoes) =>
      opcoes.map((opcao, i) =>
        i === indexOpcao
          ? { ...opcao, valores: opcao.valores.filter((_, j) => j !== indexValor) }
          : opcao,
      ),
    );
  }
}
