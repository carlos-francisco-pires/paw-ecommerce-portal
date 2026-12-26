import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  provideRouter,
} from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { roleGuard } from './role-guard';

describe('roleGuard', () => {
  let navigate: ReturnType<typeof vi.spyOn>;

  function executar(roles: string[]) {
    const route = { data: { roles } } as unknown as ActivatedRouteSnapshot;
    const state = { url: '/area' } as RouterStateSnapshot;
    return TestBed.runInInjectionContext(() => roleGuard(route, state));
  }

  function entrarComo(role: string) {
    localStorage.setItem('token', 'um-token');
    localStorage.setItem('role', role);
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient()],
    });
    const router = TestBed.inject(Router);
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('blocks a visitor and sends them to the home page', () => {
    expect(executar(['cliente'])).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('blocks a role that is not allowed', () => {
    entrarComo('cliente');

    expect(executar(['admin'])).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/']);
  });

  it('blocks a saved role when the token is missing', () => {
    localStorage.setItem('role', 'admin');

    expect(executar(['admin'])).toBe(false);
  });

  it.each([
    ['cliente', ['cliente']],
    ['loja', ['loja']],
    ['estafeta', ['estafeta']],
    ['admin', ['admin']],
    ['loja', ['admin', 'loja']],
  ])('lets the %s role in when the route allows %j', (role, roles) => {
    entrarComo(role);

    expect(executar(roles)).toBe(true);
    expect(navigate).not.toHaveBeenCalled();
  });
});
