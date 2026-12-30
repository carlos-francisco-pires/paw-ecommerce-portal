import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../product';
import { CartService, mensagemLimiteStock } from '../cart';
import { limitarQuantidade, stockDetalhe } from '../product-page';
import { NotificationService } from '../../core/notification.service';
import { Product } from '../../models';

/**
 * Product page (docs/design/02-product.png): the gallery on the left and the
 * decision on the right (price, options, stock, quantity and add to cart).
 */
@Component({
  selector: 'app-product-detail',
  standalone: false,
  styleUrl: './product-detail.css',
  templateUrl: './product-detail.html',
})
export class ProductDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly product = inject(ProductService);
  private readonly cart = inject(CartService);
  private readonly notification = inject(NotificationService);

  readonly produto = signal<Product | null>(null);
  readonly carregando = signal(true);

  readonly imagemAtual = signal('');
  readonly quantidade = signal(1);

  configuracaoEscolhida: { [nomeOpcao: string]: string } = {};
  readonly precoFinal = signal(0);

  /** Main image first, then the extra ones (each shown once). */
  readonly imagens = computed(() => {
    const produto = this.produto();
    if (!produto) {
      return [];
    }
    const todas = [produto.imagemDestaque, ...(produto.imagensAdicionais ?? [])];
    return [...new Set(todas.filter((imagem): imagem is string => !!imagem))];
  });

  readonly stock = computed(() => stockDetalhe(this.produto()?.stock ?? 0));
  readonly esgotado = computed(() => this.stock().tipo === 'esgotado');

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.carregando.set(false);
      return;
    }

    this.product.verUm(id).subscribe({
      next: (resposta) => {
        this.produto.set(resposta);
        this.imagemAtual.set(this.imagens()[0] ?? '');
        this.precoFinal.set(resposta.preco);
        this.carregando.set(false);
      },
      error: (err) => {
        console.error('Erro ao carregar produto', err);
        this.carregando.set(false);
      },
    });
  }

  selecionarImagem(imagem: string) {
    this.imagemAtual.set(imagem);
  }

  /** Quantity stepper and field: always between 1 and the stock. */
  mudarQuantidade(valor: number) {
    this.quantidade.set(limitarQuantidade(valor, this.produto()?.stock ?? 0));
  }

  aoEscolherOpcao(nomeOpcao: string, valorEscolhido: string) {
    this.configuracaoEscolhida[nomeOpcao] = valorEscolhido;

    this.recalcularPreco();
  }

  recalcularPreco() {
    const produto = this.produto();
    if (!produto) {
      return;
    }
    let preco = produto.preco;

    for (const opcao of produto.opcoesConfiguracao ?? []) {
      const valorEscolhido = this.configuracaoEscolhida[opcao.nome];

      if (valorEscolhido) {
        const valor = opcao.valores.find((v) => v.nome === valorEscolhido);

        if (valor) {
          preco += valor.precoExtra ?? 0;
        }
      }
    }

    this.precoFinal.set(preco);
  }

  adicionarAoCarrinho() {
    const produto = this.produto();
    if (!produto || this.esgotado()) {
      return;
    }

    const configuracaoParaEnviar = Object.keys(this.configuracaoEscolhida).map((nomeOpcao) => ({
      nome: nomeOpcao,
      valorEscolhido: this.configuracaoEscolhida[nomeOpcao],
    }));

    const adicionou = this.cart.adicionar({
      produtoId: produto._id,
      nome: produto.nome,
      preco: this.precoFinal(),
      quantidade: this.quantidade(),
      configuracaoEscolhida: configuracaoParaEnviar,
      stock: produto.stock,
    });

    if (!adicionou) {
      this.notification.error(mensagemLimiteStock(produto.nome, produto.stock));
      return;
    }

    const quantidade = this.quantidade();
    const texto =
      quantidade === 1
        ? `"${produto.nome}" adicionado ao carrinho`
        : `${quantidade} × "${produto.nome}" adicionados ao carrinho`;
    this.notification.successWithAction(texto, 'Ver carrinho', () =>
      this.router.navigate(['/carrinho']),
    );
  }
}
