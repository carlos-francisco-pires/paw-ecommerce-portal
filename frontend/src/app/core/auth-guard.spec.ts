import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { authGuard } from './auth-guard';

describe('authGuard', () => {
  let router: Router;

  function executar(url: string) {
    const route = {} as ActivatedRouteSnapshot;
    const state = { url } as RouterStateSnapshot;
    return TestBed.runInInjectionContext(() => authGuard(route, state));
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()],
    });
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('sends a visitor to the login page and remembers where they were going', () => {
    const resultado = executar('/encomendas?pagina=2');

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultado as UrlTree)).toBe(
      router.serializeUrl(
        router.createUrlTree(['/login'], { queryParams: { returnUrl: '/encomendas?pagina=2' } }),
      ),
    );
  });

  it('lets a logged-in user in', () => {
    localStorage.setItem('token', 'um-token');
    localStorage.setItem('role', 'cliente');

    expect(executar('/encomendas')).toBe(true);
  });
});
