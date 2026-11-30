import { ChangeDetectorRef, Component } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';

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

  erro = '';
  aguardaAprovacao = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {
    // Set by the register page after a courier signs up.
    this.aguardaAprovacao = !!this.router.getCurrentNavigation()?.extras.state?.['aguardaAprovacao'];
  }

  onSubmit() {
    if (this.loginForm.invalid) {
      return;
    }

    this.aguardaAprovacao = false;

    const credenciais = {
      email: this.loginForm.value.email!,
      password: this.loginForm.value.password!,
    };

    this.authService.login(credenciais).subscribe({
      next: () => {
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.erro = err.error?.message || 'Erro ao fazer login';
        // The app runs without zone.js, so the error (for example "account not
        // approved yet") is only shown after an explicit change detection.
        this.cdr.detectChanges();
      },
    });
  }
}