import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth.service';
import { StoreService } from '../../admin/store';
import { NavGroup, gruposGestao, textoConta } from '../navigation';

/**
 * Dark side navigation of the management pages (docs/design/06-store-orders.png).
 * Below 960 px it collapses into a top bar with a menu button.
 */
@Component({
  selector: 'app-staff-nav',
  standalone: false,
  styleUrl: './staff-nav.css',
  templateUrl: './staff-nav.html',
})
export class StaffNav implements OnInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly roleAtual = signal<string | null>(null);
  readonly nomeAtual = signal<string | null>(null);
  readonly nomeLoja = signal('Loja PAW');
  /** Whether the link list is open on small screens (always shown on desktop). */
  readonly menuAberto = signal(false);

  readonly grupos = computed<NavGroup[]>(() => gruposGestao(this.roleAtual()));
  readonly textoConta = computed(() => textoConta(this.nomeAtual()));
  readonly textoRole = computed(() => (this.roleAtual() === 'admin' ? 'admin' : 'loja'));

  constructor(
    private authService: AuthService,
    private storeService: StoreService,
    private router: Router,
    private title: Title,
  ) {}

  ngOnInit() {
    this.authService.role$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((role) => this.roleAtual.set(role));
    this.authService.nome$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((nome) => this.nomeAtual.set(nome));

    // Close the small-screen menu after choosing a page
    this.router.events
      .pipe(
        filter((evento) => evento instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => this.menuAberto.set(false));

    this.storeService.ver().subscribe({
      next: (resposta) => {
        if (resposta?.nome) {
          this.nomeLoja.set(resposta.nome);
          this.title.setTitle(resposta.nome);
        }
      },
      error: (err) => console.error('Erro ao carregar dados da loja', err),
    });
  }

  alternarMenu() {
    this.menuAberto.update((aberto) => !aberto);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }
}
