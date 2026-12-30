import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProductService } from '../product';
import { DeliveryService } from '../delivery';
import { CartService, mensagemLimiteStock } from '../cart';
import {
  EscolhaOpcoes,
  LinhaEntrega,
  configuracaoDoCarrinho,
  escolhaInicial,
  limitarQuantidade,
  linhasEntrega,
  notaPreco,
  precoComOpcoes,
  stockDetalhe,
} from '../product-page';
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
  private readonly delivery = inject(DeliveryService);
  private readonly cart = inject(CartService);
  private readonly notification = inject(NotificationService);

  readonly produto = signal<Product | null>(null);
  readonly carregando = signal(true);

  readonly imagemAtual = signal('');
  readonly quantidade = signal(1);
  readonly entregas = signal<LinhaEntrega[]>([]);

  /** Chosen value of each option; starts on the first value of each one. */
  readonly escolha = signal<EscolhaOpcoes>({});

  /** Options shown as cards (only for configurable products). */
  readonly opcoes = computed(() => {
    const produto = this.produto();
    return produto?.configuravel ? (produto.opcoesConfiguracao ?? []) : [];
  });

  /** Price and note follow the chosen options at once. */
  readonly precoFinal = computed(() =>
    precoComOpcoes(this.produto()?.preco ?? 0, this.opcoes(), this.escolha()),
  );
  readonly notaPreco = computed(() => notaPreco(this.opcoes(), this.escolha()));

  /** Main image first, then the extra ones (each shown once). */
  readonly imagens = computed(() => {
    const produto = this.produto();
    if (!produto) {
      return [];
    }
    const todas = [produto.imagemDestaque, ...(produto.imagensAdicionais ?? [])];
    return [...new Set(todas.filter((imagem): imagem is string => !!imagem))];
  });

  /** "Ficha técnica" rows; the section is hidden when there are none. */
  readonly especificacoes = computed(() => this.produto()?.especificacoes ?? []);

  readonly stock = computed(() => stockDetalhe(this.produto()?.stock ?? 0));
  readonly esgotado = computed(() => this.stock().tipo === 'esgotado');

  ngOnInit() {
    this.delivery.listarMetodos().subscribe({
      next: (metodos) => this.entregas.set(linhasEntrega(metodos)),
      error: (err) => console.error('Erro ao carregar métodos de entrega', err),
    });

    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      this.carregando.set(false);
      return;
    }

    this.product.verUm(id).subscribe({
      next: (resposta) => {
        this.produto.set(resposta);
        this.imagemAtual.set(this.imagens()[0] ?? '');
        this.escolha.set(escolhaInicial(this.opcoes()));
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
    this.escolha.update((atual) => ({ ...atual, [nomeOpcao]: valorEscolhido }));
  }

  adicionarAoCarrinho() {
    const produto = this.produto();
    if (!produto || this.esgotado()) {
      return;
    }

    const adicionou = this.cart.adicionar({
      produtoId: produto._id,
      nome: produto.nome,
      preco: this.precoFinal(),
      quantidade: this.quantidade(),
      configuracaoEscolhida: configuracaoDoCarrinho(this.opcoes(), this.escolha()),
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
