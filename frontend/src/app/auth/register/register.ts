import { Component, signal } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { PASSWORD_MIN_LENGTH } from '../../core/password-rules';

@Component({
  selector: 'app-register',
  standalone: false,
  styleUrl: './register.css',
  templateUrl: './register.html',
})
export class Register {
  registerForm = new FormGroup({
    nome: new FormControl('', [Validators.required]),
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required, Validators.minLength(PASSWORD_MIN_LENGTH)]),
    morada: new FormControl('', [Validators.required]),
    telefone: new FormControl('', [Validators.required]),
    role: new FormControl('cliente', [Validators.required]),
  });

  readonly erro = signal('');
  readonly passwordMinLength = PASSWORD_MIN_LENGTH;

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  onSubmit() {
    if (this.registerForm.invalid) {
      return;
    }

    const dados = {
      nome: this.registerForm.value.nome!,
      email: this.registerForm.value.email!,
      password: this.registerForm.value.password!,
      morada: this.registerForm.value.morada!,
      telefone: this.registerForm.value.telefone!,
      role: this.registerForm.value.role!,
    };

    this.authService.register(dados).subscribe({
      next: (resposta) => {
        // Couriers get no token: tell the login page to explain that an
        // administrator must approve the account first.
        const extras = resposta?.aguardaAprovacao ? { state: { aguardaAprovacao: true } } : {};
        this.router.navigate(['/login'], extras);
      },
      error: (err) => {
        this.erro.set(err.error?.message || 'Erro ao fazer registro');
      },
    });
  }
}
