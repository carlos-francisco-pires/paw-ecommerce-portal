import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Subscription } from 'rxjs';
import { ComparisonService } from '../comparison';
import { Product } from '../../models';

@Component({
  selector: 'app-compare-products',
  standalone: false,
  styleUrl: './compare-products.css',
  templateUrl: './compare-products.html',
})
export class CompareProducts implements OnInit, OnDestroy {
  produtos: Product[] = [];

  /**
   * Keeps every product column readable (at least 150 px) next to the feature
   * column. On small screens the table then scrolls inside its own container
   * instead of squeezing the columns.
   */
  get larguraMinimaTabela(): number {
    return 120 + this.produtos.length * 150;
  }
  private subscricao!: Subscription;

  constructor(
    private comparison: ComparisonService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.subscricao = this.comparison.produtos$.subscribe((produtos) => {
      this.produtos = produtos;
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy() {
    this.subscricao.unsubscribe();
  }

  remover(produtoId: string) {
    this.comparison.remover(produtoId);
  }

  limpar() {
    this.comparison.limpar();
  }
}
