import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  CartService,
  ItemCarrinho,
  NovoItemCarrinho,
  chaveDaLinha,
  mensagemLimiteStock,
} from './cart';

const STORAGE_KEY = 'carrinho';

// Builds a product to add, with sensible defaults for the fields a test does not care about
function novoItem(dados: Partial<NovoItemCarrinho> = {}): NovoItemCarrinho {
  return {
    produtoId: 'p1',
    nome: 'Rato sem fios',
    preco: 10,
    quantidade: 1,
    configuracaoEscolhida: [],
    ...dados,
  };
}

function guardado(): ItemCarrinho[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

describe('chaveDaLinha', () => {
  it('gives the same key whatever the order of the options', () => {
    const a = chaveDaLinha('p1', [
      { nome: 'RAM', valorEscolhido: '16GB' },
      { nome: 'Cor', valorEscolhido: 'Preto' },
    ]);
    const b = chaveDaLinha('p1', [
      { nome: 'Cor', valorEscolhido: 'Preto' },
      { nome: 'RAM', valorEscolhido: '16GB' },
    ]);
    expect(a).toBe(b);
  });

  it('gives different keys for different configurations', () => {
    expect(chaveDaLinha('p1', [{ nome: 'RAM', valorEscolhido: '16GB' }])).not.toBe(
      chaveDaLinha('p1', [{ nome: 'RAM', valorEscolhido: '32GB' }]),
    );
  });
});

describe('mensagemLimiteStock', () => {
  it('uses the singular for one unit and the plural otherwise', () => {
    expect(mensagemLimiteStock('Rato', 1)).toBe('Só há 1 unidade de "Rato" em stock.');
    expect(mensagemLimiteStock('Rato', 3)).toBe('Só há 3 unidades de "Rato" em stock.');
  });
});

describe('CartService', () => {
  let cart: CartService;

  // The service reads localStorage when it is created, so tests that need a
  // saved cart set it first and then call this.
  function criarServico(): CartService {
    return TestBed.inject(CartService);
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('adding', () => {
    beforeEach(() => {
      cart = criarServico();
    });

    it('starts empty', async () => {
      expect(await firstValueFrom(cart.itens$)).toEqual([]);
      expect(cart.getTotal()).toBe(0);
    });

    it('adds a new line with its key and saves it', async () => {
      expect(cart.adicionar(novoItem({ quantidade: 2 }))).toBe(true);

      const itens = await firstValueFrom(cart.itens$);
      expect(itens).toHaveLength(1);
      expect(itens[0].chave).toBe(chaveDaLinha('p1', []));
      expect(itens[0].quantidade).toBe(2);
      expect(guardado()).toEqual(itens);
    });

    it('treats a missing configuration as no options', async () => {
      const semConfiguracao = {
        ...novoItem(),
        configuracaoEscolhida: undefined,
      } as unknown as NovoItemCarrinho;
      cart.adicionar(semConfiguracao);

      const [linha] = await firstValueFrom(cart.itens$);
      expect(linha.configuracaoEscolhida).toEqual([]);
      expect(linha.chave).toBe(chaveDaLinha('p1', []));
    });
  });

  describe('merging configurations', () => {
    beforeEach(() => {
      cart = criarServico();
    });

    it('adds up the quantity when the same configuration is added again, in any option order', async () => {
      cart.adicionar(
        novoItem({
          configuracaoEscolhida: [
            { nome: 'RAM', valorEscolhido: '16GB' },
            { nome: 'Cor', valorEscolhido: 'Preto' },
          ],
        }),
      );
      cart.adicionar(
        novoItem({
          quantidade: 2,
          configuracaoEscolhida: [
            { nome: 'Cor', valorEscolhido: 'Preto' },
            { nome: 'RAM', valorEscolhido: '16GB' },
          ],
        }),
      );

      const itens = await firstValueFrom(cart.itens$);
      expect(itens).toHaveLength(1);
      expect(itens[0].quantidade).toBe(3);
    });

    it('keeps different configurations of the same product on separate lines', async () => {
      cart.adicionar(
        novoItem({ configuracaoEscolhida: [{ nome: 'RAM', valorEscolhido: '16GB' }] }),
      );
      cart.adicionar(
        novoItem({ configuracaoEscolhida: [{ nome: 'RAM', valorEscolhido: '32GB' }] }),
      );

      expect(await firstValueFrom(cart.itens$)).toHaveLength(2);
    });

    it('does not change the lines already emitted when a product is added again', async () => {
      cart.adicionar(novoItem());
      const antes = await firstValueFrom(cart.itens$);

      cart.adicionar(novoItem());

      expect(antes[0].quantidade).toBe(1);
      expect((await firstValueFrom(cart.itens$))[0].quantidade).toBe(2);
    });
  });

  describe('stock limits', () => {
    beforeEach(() => {
      cart = criarServico();
    });

    it('refuses to add more units than the stock and changes nothing', async () => {
      expect(cart.adicionar(novoItem({ quantidade: 3, stock: 3 }))).toBe(true);
      expect(cart.adicionar(novoItem({ quantidade: 1, stock: 3 }))).toBe(false);

      expect((await firstValueFrom(cart.itens$))[0].quantidade).toBe(3);
      expect(guardado()[0].quantidade).toBe(3);
    });

    it('shares the stock between configurations of the same product', () => {
      const ram16 = [{ nome: 'RAM', valorEscolhido: '16GB' }];
      const ram32 = [{ nome: 'RAM', valorEscolhido: '32GB' }];
      cart.adicionar(novoItem({ quantidade: 3, stock: 5, configuracaoEscolhida: ram16 }));

      expect(
        cart.adicionar(novoItem({ quantidade: 3, stock: 5, configuracaoEscolhida: ram32 })),
      ).toBe(false);
      expect(
        cart.adicionar(novoItem({ quantidade: 2, stock: 5, configuracaoEscolhida: ram32 })),
      ).toBe(true);
      expect(cart.maximoDaLinha(chaveDaLinha('p1', ram16))).toBe(3);
      expect(cart.maximoDaLinha(chaveDaLinha('p1', ram32))).toBe(2);
    });

    it('keeps the latest stock on every line of the product', async () => {
      const ram16 = [{ nome: 'RAM', valorEscolhido: '16GB' }];
      const ram32 = [{ nome: 'RAM', valorEscolhido: '32GB' }];
      cart.adicionar(novoItem({ stock: 10, configuracaoEscolhida: ram16 }));
      cart.adicionar(novoItem({ stock: 4, configuracaoEscolhida: ram32 }));

      const itens = await firstValueFrom(cart.itens$);
      expect(itens.map((item) => item.stock)).toEqual([4, 4]);
    });

    it('does not limit products from other ids', () => {
      cart.adicionar(novoItem({ quantidade: 2, stock: 2 }));
      expect(cart.adicionar(novoItem({ produtoId: 'p2', quantidade: 2, stock: 2 }))).toBe(true);
    });

    it('has no limit when the stock is unknown', () => {
      cart.adicionar(novoItem({ quantidade: 50 }));
      expect(cart.maximoDaLinha(chaveDaLinha('p1', []))).toBe(Infinity);
      expect(cart.atualizarQuantidade(chaveDaLinha('p1', []), 100)).toBe(true);
    });

    it('updates the quantity up to the stock and refuses above it', async () => {
      const chave = chaveDaLinha('p1', []);
      cart.adicionar(novoItem({ stock: 3 }));

      expect(cart.atualizarQuantidade(chave, 3)).toBe(true);
      expect((await firstValueFrom(cart.itens$))[0].quantidade).toBe(3);

      expect(cart.atualizarQuantidade(chave, 4)).toBe(false);
      expect((await firstValueFrom(cart.itens$))[0].quantidade).toBe(3);
      expect(guardado()[0].quantidade).toBe(3);
    });

    it('has no limit for a line that does not exist', () => {
      expect(cart.maximoDaLinha('linha-que-nao-existe')).toBe(Infinity);
    });
  });

  it('never gives a negative maximum when a saved cart has more units than the stock', () => {
    const ram16 = [{ nome: 'RAM', valorEscolhido: '16GB' }];
    const ram32 = [{ nome: 'RAM', valorEscolhido: '32GB' }];
    // Saved when there was more stock: 4 + 1 units, but only 2 left now
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { ...novoItem({ quantidade: 4, stock: 2, configuracaoEscolhida: ram16 }) },
        { ...novoItem({ quantidade: 1, stock: 2, configuracaoEscolhida: ram32 }) },
      ]),
    );

    cart = criarServico();

    expect(cart.maximoDaLinha(chaveDaLinha('p1', ram32))).toBe(0);
    expect(cart.atualizarQuantidade(chaveDaLinha('p1', ram32), 2)).toBe(false);
  });

  describe('removing', () => {
    beforeEach(() => {
      cart = criarServico();
    });

    it('removes only the chosen line and saves the cart', async () => {
      cart.adicionar(novoItem());
      cart.adicionar(novoItem({ produtoId: 'p2', nome: 'Teclado' }));

      cart.remover(chaveDaLinha('p1', []));

      const itens = await firstValueFrom(cart.itens$);
      expect(itens.map((item) => item.produtoId)).toEqual(['p2']);
      expect(guardado().map((item) => item.produtoId)).toEqual(['p2']);
    });

    it('returns the removed line and its position, and undo puts it back in place', async () => {
      const config = [{ nome: 'RAM', valorEscolhido: '32 GB' }];
      cart.adicionar(novoItem());
      cart.adicionar(novoItem({ produtoId: 'p2', nome: 'Portátil', quantidade: 2, configuracaoEscolhida: config }));
      cart.adicionar(novoItem({ produtoId: 'p3', nome: 'Teclado' }));

      const removida = cart.remover(chaveDaLinha('p2', config));
      expect(removida?.posicao).toBe(1);
      expect((await firstValueFrom(cart.itens$)).map((item) => item.produtoId)).toEqual(['p1', 'p3']);

      cart.restaurar(removida!);

      const itens = await firstValueFrom(cart.itens$);
      expect(itens.map((item) => item.produtoId)).toEqual(['p1', 'p2', 'p3']);
      expect(itens[1].quantidade).toBe(2);
      expect(itens[1].configuracaoEscolhida).toEqual(config);
      expect(guardado().map((item) => item.produtoId)).toEqual(['p1', 'p2', 'p3']);
    });

    it('returns null when the line does not exist', () => {
      expect(cart.remover('nao-existe|')).toBeNull();
    });

    it('joins the units when the same configuration was added again before undo', async () => {
      cart.adicionar(novoItem({ quantidade: 2 }));
      const removida = cart.remover(chaveDaLinha('p1', []))!;
      cart.adicionar(novoItem({ quantidade: 1 }));

      cart.restaurar(removida);

      const itens = await firstValueFrom(cart.itens$);
      expect(itens).toHaveLength(1);
      expect(itens[0].quantidade).toBe(3);
    });

    it('puts a line back at the end when the cart got shorter meanwhile', async () => {
      cart.adicionar(novoItem());
      cart.adicionar(novoItem({ produtoId: 'p2' }));
      const removida = cart.remover(chaveDaLinha('p2', []))!;
      cart.remover(chaveDaLinha('p1', []));

      cart.restaurar(removida);

      expect((await firstValueFrom(cart.itens$)).map((item) => item.produtoId)).toEqual(['p2']);
    });

    it('empties the cart', async () => {
      cart.adicionar(novoItem());
      cart.adicionar(novoItem({ produtoId: 'p2' }));

      cart.limpar();

      expect(await firstValueFrom(cart.itens$)).toEqual([]);
      expect(guardado()).toEqual([]);
      expect(cart.getTotal()).toBe(0);
    });
  });

  describe('totals', () => {
    beforeEach(() => {
      cart = criarServico();
    });

    it('adds price times quantity for every line', () => {
      cart.adicionar(novoItem({ preco: 12.5, quantidade: 2 }));
      cart.adicionar(novoItem({ produtoId: 'p2', preco: 30, quantidade: 1 }));

      expect(cart.getTotal()).toBe(55);
    });

    it('follows quantity changes and removals', () => {
      cart.adicionar(novoItem({ preco: 10 }));
      cart.adicionar(novoItem({ produtoId: 'p2', preco: 5 }));

      cart.atualizarQuantidade(chaveDaLinha('p1', []), 3);
      expect(cart.getTotal()).toBe(35);

      cart.remover(chaveDaLinha('p2', []));
      expect(cart.getTotal()).toBe(30);
    });
  });

  describe('loading from localStorage', () => {
    it('restores the saved lines', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          {
            chave: chaveDaLinha('p1', []),
            produtoId: 'p1',
            nome: 'Rato',
            preco: 10,
            quantidade: 2,
            configuracaoEscolhida: [],
            stock: 5,
          },
        ]),
      );

      cart = criarServico();

      const itens = await firstValueFrom(cart.itens$);
      expect(itens).toHaveLength(1);
      expect(itens[0].quantidade).toBe(2);
      expect(cart.getTotal()).toBe(20);
    });

    it('migrates old lines without a key and merges equal configurations', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          {
            produtoId: 'p1',
            nome: 'Portátil',
            preco: 800,
            quantidade: 1,
            configuracaoEscolhida: [
              { nome: 'RAM', valorEscolhido: '16GB' },
              { nome: 'Cor', valorEscolhido: 'Cinza' },
            ],
          },
          {
            produtoId: 'p1',
            nome: 'Portátil',
            preco: 800,
            quantidade: 2,
            configuracaoEscolhida: [
              { nome: 'Cor', valorEscolhido: 'Cinza' },
              { nome: 'RAM', valorEscolhido: '16GB' },
            ],
          },
        ]),
      );

      cart = criarServico();

      const itens = await firstValueFrom(cart.itens$);
      expect(itens).toHaveLength(1);
      expect(itens[0].quantidade).toBe(3);
      expect(itens[0].chave).toBe(
        chaveDaLinha('p1', [
          { nome: 'Cor', valorEscolhido: 'Cinza' },
          { nome: 'RAM', valorEscolhido: '16GB' },
        ]),
      );
    });

    it('drops invalid lines and fixes invalid quantities', async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          null,
          { nome: 'Sem id' },
          { produtoId: 'p1', nome: 'Rato', preco: 10, quantidade: -2 },
          {
            produtoId: 'p2',
            nome: 'Teclado',
            preco: 20,
            quantidade: 1.5,
            configuracaoEscolhida: 'x',
          },
        ]),
      );

      cart = criarServico();

      const itens = await firstValueFrom(cart.itens$);
      expect(itens.map((item) => [item.produtoId, item.quantidade])).toEqual([
        ['p1', 1],
        ['p2', 1],
      ]);
      expect(itens[1].configuracaoEscolhida).toEqual([]);
    });

    it('starts empty when the saved cart is not valid JSON or not a list', async () => {
      localStorage.setItem(STORAGE_KEY, '{not json');
      cart = criarServico();
      expect(await firstValueFrom(cart.itens$)).toEqual([]);

      TestBed.resetTestingModule();
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ produtoId: 'p1' }));
      cart = TestBed.inject(CartService);
      expect(await firstValueFrom(cart.itens$)).toEqual([]);
    });
  });
});
