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
}

// What a component sends to add a product (the line key is built by the service)
export type NovoItemCarrinho = Omit<ItemCarrinho, 'chave'>;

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

  limpar() {
    this.publicar([]);
  }

  remover(chave: string) {
    this.publicar(this.itensSubject.value.filter((item) => item.chave !== chave));
  }

  atualizarQuantidade(chave: string, novaQuantidade: number) {
    const novosItens = this.itensSubject.value.map((item) =>
      item.chave === chave ? { ...item, quantidade: novaQuantidade } : item,
    );
    this.publicar(novosItens);
  }

  adicionar(novoItem: NovoItemCarrinho) {
    const configuracao = novoItem.configuracaoEscolhida || [];
    const linha: ItemCarrinho = {
      ...novoItem,
      configuracaoEscolhida: configuracao,
      chave: chaveDaLinha(novoItem.produtoId, configuracao),
    };

    const novosItens = this.itensSubject.value.map((item) => ({ ...item }));
    this.juntarLinha(novosItens, linha);
    this.publicar(novosItens);
  }

  getTotal(): number {
    let total = 0;
    for (const item of this.itensSubject.value) {
      total += item.preco * item.quantidade;
    }
    return total;
  }
}
