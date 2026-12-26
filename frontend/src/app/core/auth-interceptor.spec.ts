import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth-interceptor';
import { AuthService } from './auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let router: Router;
  let auth: AuthService;
  let navigate: ReturnType<typeof vi.spyOn>;

  function entrar() {
    localStorage.setItem('token', 'um-token');
    localStorage.setItem('role', 'cliente');
    localStorage.setItem('nome', 'Ana');
  }

  // Sends a GET and returns a promise for its outcome, so the test can answer it first
  function pedir(url = '/api/orders') {
    return firstValueFrom(http.get(url)).then(
      (corpo) => ({ corpo, erro: null }),
      (erro) => ({ corpo: null, erro }),
    );
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    auth = TestBed.inject(AuthService);
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('adds the token to the request when the user is logged in', async () => {
    entrar();

    const resposta = pedir();
    const pedido = httpMock.expectOne('/api/orders');
    expect(pedido.request.headers.get('Authorization')).toBe('Bearer um-token');
    pedido.flush([]);

    expect((await resposta).corpo).toEqual([]);
  });

  it('sends no Authorization header for a visitor', async () => {
    const resposta = pedir('/api/products');
    const pedido = httpMock.expectOne('/api/products');
    expect(pedido.request.headers.has('Authorization')).toBe(false);
    pedido.flush([]);

    await resposta;
  });

  it('logs the user out and sends them to login with the current page on a 401', async () => {
    entrar();
    vi.spyOn(router, 'url', 'get').mockReturnValue('/minhas-encomendas');

    const resposta = pedir();
    httpMock
      .expectOne('/api/orders')
      .flush({ message: 'Token inválido' }, { status: 401, statusText: 'Unauthorized' });

    const { erro } = await resposta;
    expect(erro?.status).toBe(401);
    expect(auth.isLoggedIn()).toBe(false);
    expect(localStorage.getItem('role')).toBeNull();
    expect(localStorage.getItem('nome')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login'], {
      queryParams: { returnUrl: '/minhas-encomendas' },
    });
  });

  it('stays on the login page on a 401 from a failed login', async () => {
    vi.spyOn(router, 'url', 'get').mockReturnValue('/login?returnUrl=%2Fcarrinho');

    const resposta = pedir('/api/auth/login');
    httpMock
      .expectOne('/api/auth/login')
      .flush({ message: 'Credenciais inválidas' }, { status: 401, statusText: 'Unauthorized' });

    expect((await resposta).erro?.status).toBe(401);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps the session and passes other errors on', async () => {
    entrar();

    const resposta = pedir();
    httpMock
      .expectOne('/api/orders')
      .flush({ message: 'Sem permissão' }, { status: 403, statusText: 'Forbidden' });

    expect((await resposta).erro?.status).toBe(403);
    expect(auth.isLoggedIn()).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
