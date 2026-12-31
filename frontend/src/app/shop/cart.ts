import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface OpcaoEscolhida {
  nome: string;
  valorEscolhido: string;
}

export interface ItemCarrinho {
  // Identifies the line: the product id plus its chosen configuration
  chave: string;
  produtoId: string;
  nome: string;
  preco: number;
  quantidade: number;
  configuracaoEscolhida: OpcaoEscolhida[];
  // Units in stock when the product was added (missing in carts saved
  // before this field existed; the API still checks the stock at checkout)
  stock?: number;
}

// What a component sends to add a product (the line key is built by the service)
export type NovoItemCarrinho = Omit<ItemCarrinho, 'chave'>;

// A removed line and where it was, kept to undo the removal
export interface LinhaRemovida {
  linha: ItemCarrinho;
  posicao: number;
}

const STORAGE_KEY = 'carrinho';

// Builds the line key from the product id and the options sorted by name,
// so the same configuration always gives the same key, whatever the order
// in which the options were chosen.
export function chaveDaLinha(produtoId: string, configuracao: OpcaoEscolhida[] = []): string {
  const opcoes = [...configuracao]
    .sort((a, b) => a.nome.localeCompare(b.nome))
    .map((opcao) => `${opcao.nome}=${opcao.valorEscolhido}`)
    .join(';');
  return `${produtoId}|${opcoes}`;
}

// Message shown when the quantity cannot go up because of the stock
export function mensagemLimiteStock(nomeProduto: string, stock: number): string {
  const unidades = stock === 1 ? '1 unidade' : `${stock} unidades`;
  return `Só há ${unidades} de "${nomeProduto}" em stock.`;
}

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private itensSubject = new BehaviorSubject<ItemCarrinho[]>(this.carregarDoStorage());
  itens$ = this.itensSubject.asObservable();

  // Reads the saved cart and migrates lines saved before the line key
  // existed. Anything unreadable is dropped instead of breaking the shop.
  private carregarDoStorage(): ItemCarrinho[] {
    try {
      const guardado = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(guardado)) {
        return [];
      }

      const itens: ItemCarrinho[] = [];
      for (const item of guardado) {
        if (!item || typeof item.produtoId !== 'string') {
          continue;
        }
        const configuracao = Array.isArray(item.configuracaoEscolhida)
          ? item.configuracaoEscolhida
          : [];
        const quantidade = Number.isInteger(item.quantidade) && item.quantidade > 0 ? item.quantidade : 1;
        const linha: ItemCarrinho = {
          ...item,
          chave: chaveDaLinha(item.produtoId, configuracao),
          configuracaoEscolhida: configuracao,
          quantidade,
        };
        this.juntarLinha(itens, linha);
      }
      return itens;
    } catch {
      return [];
    }
  }

  private guardarNoStorage(itens: ItemCarrinho[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(itens));
  }

  private publicar(itens: ItemCarrinho[]) {
    this.itensSubject.next(itens);
    this.guardarNoStorage(itens);
  }

  // Adds a line to the list, or increases the line with the same key
  private juntarLinha(itens: ItemCarrinho[], linha: ItemCarrinho) {
    const existente = itens.find((item) => item.chave === linha.chave);
    if (existente) {
      existente.quantidade += linha.quantidade;
    } else {
      itens.push(linha);
    }
  }

  // Highest quantity a line can have. The stock belongs to the product, so
  // the other configurations of the same product use part of it.
  maximoDaLinha(chave: string): number {
    const itens = this.itensSubject.value;
    const linha = itens.find((item) => item.chave === chave);
    if (!linha || typeof linha.stock !== 'number') {
      return Infinity;
    }
    const usadoNoutrasLinhas = itens
      .filter((item) => item.produtoId === linha.produtoId && item.chave !== chave)
      .reduce((soma, item) => soma + item.quantidade, 0);
    return Math.max(linha.stock - usadoNoutrasLinhas, 0);
  }

  limpar() {
    this.publicar([]);
  }

  /**
   * Removes a line and returns it with its position, so the caller can offer
   * "Desfazer" (see restaurar). Returns null when the line does not exist.
   */
  remover(chave: string): LinhaRemovida | null {
    const itens = this.itensSubject.value;
    const posicao = itens.findIndex((item) => item.chave === chave);
    if (posicao === -1) {
      return null;
    }
    const linha = { ...itens[posicao] };
    this.publicar(itens.filter((item) => item.chave !== chave));
    return { linha, posicao };
  }

  /**
   * Puts a removed line back where it was, with the same quantity and options.
   * If the same configuration was added again meanwhile, the units are joined.
   */
  restaurar({ linha, posicao }: LinhaRemovida) {
    const novosItens = this.itensSubject.value.map((item) => ({ ...item }));
    const existente = novosItens.find((item) => item.chave === linha.chave);
    if (existente) {
      existente.quantidade += linha.quantidade;
    } else {
      novosItens.splice(Math.min(posicao, novosItens.length), 0, { ...linha });
    }
    this.publicar(novosItens);
  }

  // Returns false, and keeps the quantity, when it would go above the stock
  atualizarQuantidade(chave: string, novaQuantidade: number): boolean {
    if (novaQuantidade > this.maximoDaLinha(chave)) {
      return false;
    }
    const novosItens = this.itensSubject.value.map((item) =>
      item.chave === chave ? { ...item, quantidade: novaQuantidade } : item,
    );
    this.publicar(novosItens);
    return true;
  }

  // Returns false, and changes nothing, when there is not enough stock
  adicionar(novoItem: NovoItemCarrinho): boolean {
    const configuracao = novoItem.configuracaoEscolhida || [];
    const linha: ItemCarrinho = {
      ...novoItem,
      configuracaoEscolhida: configuracao,
      chave: chaveDaLinha(novoItem.produtoId, configuracao),
    };

    const novosItens = this.itensSubject.value.map((item) => ({ ...item }));

    if (typeof linha.stock === 'number') {
      const totalDoProduto = novosItens
        .filter((item) => item.produtoId === linha.produtoId)
        .reduce((soma, item) => soma + item.quantidade, 0);
      if (totalDoProduto + linha.quantidade > linha.stock) {
        return false;
      }
      // Keep the most recent stock on every line of this product
      for (const item of novosItens) {
        if (item.produtoId === linha.produtoId) {
          item.stock = linha.stock;
        }
      }
    }

    this.juntarLinha(novosItens, linha);
    this.publicar(novosItens);
    return true;
  }

  getTotal(): number {
    let total = 0;
    for (const item of this.itensSubject.value) {
      total += item.preco * item.quantidade;
    }
    return total;
  }
}
