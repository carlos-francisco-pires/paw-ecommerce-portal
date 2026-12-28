import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { eAreaGestao } from './shared/navigation';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  standalone: false,
  styleUrl: './app.css',
})
export class App {
  private readonly router = inject(Router);

  /** True on management pages, which use the staff layout instead of the header. */
  protected readonly areaGestao = toSignal(
    this.router.events.pipe(
      filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
      map((evento) => eAreaGestao(evento.urlAfterRedirects)),
    ),
    { initialValue: eAreaGestao(this.router.url) },
  );
}
