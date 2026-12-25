import { Component, signal } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { PASSWORD_MIN_LENGTH } from '../../core/password-rules';

@Component({
  selector: 'app-change-password',
  standalone: false,
  styleUrl: './change-password.css',
  templateUrl: './change-password.html',
})
export class ChangePassword {
  readonly erro = signal('');
  readonly sucesso = signal(false);
  readonly passwordMinLength = PASSWORD_MIN_LENGTH;

  passwordForm = new FormGroup({
    passwordAtual: new FormControl('', [Validators.required]),
    novaPassword: new FormControl('', [Validators.required, Validators.minLength(PASSWORD_MIN_LENGTH)]),
  });

  constructor(private authService: AuthService) {}

  onSubmit() {
    if (this.passwordForm.invalid) {
      return;
    }

    this.authService
      .changePassword({
        passwordAtual: this.passwordForm.value.passwordAtual!,
        novaPassword: this.passwordForm.value.novaPassword!,
      })
      .subscribe({
        next: () => {
          this.sucesso.set(true);
          this.erro.set('');
          this.passwordForm.reset();
        },
        error: (err) => {
          this.erro.set(err.error?.message || 'Erro ao alterar password');
          this.sucesso.set(false);
        },
      });
  }
}
