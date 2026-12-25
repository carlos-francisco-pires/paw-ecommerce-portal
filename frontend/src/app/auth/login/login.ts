import { ChangeDetectorRef, Component, signal } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { isInternalUrl } from '../../core/return-url';

@Component({
  selector: 'app-login',
  standalone: false,
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {

  loginForm = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
  });

  readonly erro = signal('');
  readonly aguardaAprovacao = signal(false);
  // Internal route to open after login (set by the auth guard); null otherwise.
  returnUrl: string | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {
    // Set by the register page after a courier signs up.
    this.aguardaAprovacao.set(!!this.router.getCurrentNavigation()?.extras.state?.['aguardaAprovacao']);

    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    this.returnUrl = isInternalUrl(returnUrl) ? returnUrl : null;
  }

  get vemDoCheckout(): boolean {
    return !!this.returnUrl?.startsWith('/checkout');
  }

  onSubmit() {
    if (this.loginForm.invalid) {
      return;
    }

    this.aguardaAprovacao.set(false);

    const credenciais = {
      email: this.loginForm.value.email!,
      password: this.loginForm.value.password!,
    };

    this.authService.login(credenciais).subscribe({
      next: () => {
        this.router.navigateByUrl(this.returnUrl ?? '/');
      },
      error: (err) => {
        this.erro.set(err.error?.message || 'Erro ao fazer login');
        // The app runs without zone.js, so the error (for example "account not
        // approved yet") is only shown after an explicit change detection.
        this.cdr.detectChanges();
      },
    });
  }
}