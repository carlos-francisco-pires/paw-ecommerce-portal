import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ProductService } from '../product';
import { CartService, mensagemLimiteStock } from '../cart';
import { NotificationService } from '../../core/notification.service';
import { Product } from '../../models';

@Component({
  selector: 'app-product-detail',
  standalone: false,
  styleUrl: './product-detail.css',
  templateUrl: './product-detail.html',
})
export class ProductDetail implements OnInit {
  readonly produto = signal<Product | null>(null);
  readonly carregando = signal(true);
  readonly adicionado = signal(false);

  readonly imagemAtual = signal('');

  configuracaoEscolhida: { [nomeOpcao: string]: string } = {};
  readonly precoFinal = signal(0);

  constructor(
    private route: ActivatedRoute,
    private product: ProductService,
    private cart: CartService,
    private cdr: ChangeDetectorRef,
    private notification: NotificationService,
  ) {}

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.product.verUm(id).subscribe({
        next: (resposta) => {
          this.produto.set(resposta);

          this.imagemAtual.set(resposta.imagemDestaque);

          this.precoFinal.set(resposta.preco);

          this.carregando.set(false);

          this.cdr.detectChanges();
        },

        error: (err) => {
          console.error('Erro ao carregar produto', err);

          this.carregando.set(false);

          this.cdr.detectChanges();
        },
      });
    } else {
      this.carregando.set(false);
    }
  }

  selecionarImagem(imagem: string) {
    this.imagemAtual.set(imagem);
  }

  aoEscolherOpcao(nomeOpcao: string, valorEscolhido: string) {
    this.configuracaoEscolhida[nomeOpcao] = valorEscolhido;

    this.recalcularPreco();
  }

  recalcularPreco() {
    let preco = this.produto().preco;

    for (const opcao of this.produto().opcoesConfiguracao) {
      const valorEscolhido = this.configuracaoEscolhida[opcao.nome];

      if (valorEscolhido) {
        const valor = opcao.valores.find((v) => v.nome === valorEscolhido);

        if (valor) {
          preco += valor.precoExtra;
        }
      }
    }

    this.precoFinal.set(preco);

    this.cdr.detectChanges();
  }

  adicionarAoCarrinho() {
    const configuracaoParaEnviar = Object.keys(this.configuracaoEscolhida).map((nomeOpcao) => ({
      nome: nomeOpcao,
      valorEscolhido: this.configuracaoEscolhida[nomeOpcao],
    }));

    const adicionou = this.cart.adicionar({
      produtoId: this.produto()._id,

      nome: this.produto().nome,

      preco: this.precoFinal(),

      quantidade: 1,

      configuracaoEscolhida: configuracaoParaEnviar,

      stock: this.produto().stock,
    });

    if (!adicionou) {
      this.notification.error(mensagemLimiteStock(this.produto().nome, this.produto().stock));
      return;
    }

    this.adicionado.set(true);

    setTimeout(() => {
      this.adicionado.set(false);

      this.cdr.detectChanges();
    }, 2000);
  }
}
