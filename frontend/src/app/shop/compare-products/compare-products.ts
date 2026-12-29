import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ComparisonService } from '../comparison';
import { ProductService } from '../product';
import { Product } from '../../models';

/** Reads the ids of /comparar?ids=a,b (empty values and repeats are ignored). */
export function idsDoLink(valor: string | null): string[] {
  const ids = (valor ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id !== '');
  return [...new Set(ids)];
}

@Component({
  selector: 'app-compare-products',
  standalone: false,
  styleUrl: './compare-products.css',
  templateUrl: './compare-products.html',
})
export class CompareProducts implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly comparison = inject(ComparisonService);
  private readonly productService = inject(ProductService);

  readonly produtos = signal<Product[]>([]);
  readonly carregando = signal(false);

  /**
   * Keeps every product column readable (at least 150 px) next to the feature
   * column. On small screens the table then scrolls inside its own container
   * instead of squeezing the columns.
   */
  readonly larguraMinimaTabela = computed(() => 120 + this.produtos().length * 150);

  ngOnInit() {
    const ids = idsDoLink(this.route.snapshot.queryParamMap.get('ids'));
    const atuais = this.comparison.ids();

    // The catalogue link (or a shared link) names the products: load them
    // when they are not the ones already selected in this browser.
    if (ids.length > 0 && ids.join(',') !== atuais.join(',')) {
      this.carregarDoLink(ids);
    }

    this.comparison.produtos$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((produtos) => {
      this.produtos.set(produtos);
      if (!this.carregando()) {
        this.atualizarLink(produtos);
      }
    });
  }

  private carregarDoLink(ids: string[]) {
    this.carregando.set(true);
    forkJoin(
      ids.map((id) => this.productService.verUm(id).pipe(catchError(() => of(null)))),
    ).subscribe((resultados) => {
      this.comparison.limpar();
      // adicionar keeps the rules (same category, at most 5); deleted
      // products come back as null and are skipped
      for (const produto of resultados) {
        if (produto) {
          this.comparison.adicionar(produto);
        }
      }
      this.carregando.set(false);
      this.atualizarLink(this.produtos());
    });
  }

  /** Keeps ?ids= in step with the selection, so a reload shows the same table. */
  private atualizarLink(produtos: Product[]) {
    const ids = produtos.map((p) => p._id).join(',');
    if (ids === (this.route.snapshot.queryParamMap.get('ids') ?? '')) {
      return;
    }
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ids: ids || null },
      replaceUrl: true,
    });
  }

  remover(produtoId: string) {
    this.comparison.remover(produtoId);
  }

  limpar() {
    this.comparison.limpar();
  }
}
