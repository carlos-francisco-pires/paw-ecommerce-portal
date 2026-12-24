import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { UserService } from '../../admin/user';
import { AuthService } from '../../core/auth.service';
import { NotificationService } from '../../core/notification.service';
import { MORADA_MAX_LENGTH, NOME_MAX_LENGTH, TELEFONE_PATTERN } from '../../core/profile-rules';
import { User } from '../../models';

@Component({
  selector: 'app-profile',
  standalone: false,
  styleUrl: './profile.css',
  templateUrl: './profile.html',
})
export class Profile implements OnInit {
  utilizador: User | null = null;
  carregando = true;
  aGuardar = false;

  readonly nomeMaxLength = NOME_MAX_LENGTH;
  readonly moradaMaxLength = MORADA_MAX_LENGTH;

  // Only the fields the API allows the user to change (PATCH /api/users/me)
  perfilForm = new FormGroup({
    nome: new FormControl('', [
      Validators.required,
      Validators.maxLength(NOME_MAX_LENGTH),
      Validators.pattern(/\S/),
    ]),
    telefone: new FormControl('', [Validators.required, Validators.pattern(TELEFONE_PATTERN)]),
    morada: new FormControl('', [
      Validators.required,
      Validators.maxLength(MORADA_MAX_LENGTH),
      Validators.pattern(/\S/),
    ]),
  });

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private notification: NotificationService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.userService.verMeu().subscribe({
      next: (resposta) => {
        this.mostrarUtilizador(resposta);
        // Sessions started before the name was stored also get it in the navbar
        this.authService.atualizarNome(resposta?.nome);
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar perfil', err);
        this.carregando = false;
        this.cdr.detectChanges();
      },
    });
  }

  guardar() {
    if (this.perfilForm.invalid || this.aGuardar) {
      this.perfilForm.markAllAsTouched();
      return;
    }

    const valores = this.perfilForm.getRawValue();
    this.aGuardar = true;
    this.userService
      .atualizarMeu({
        nome: valores.nome!.trim(),
        telefone: valores.telefone!.trim(),
        morada: valores.morada!.trim(),
      })
      .subscribe({
        next: (resposta) => {
          this.mostrarUtilizador(resposta);
          this.authService.atualizarNome(resposta.nome);
          this.aGuardar = false;
          this.notification.success('Perfil atualizado');
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.aGuardar = false;
          this.notification.error(err.error?.message || 'Erro ao atualizar o perfil');
          this.cdr.detectChanges();
        },
      });
  }

  /** Discards unsaved changes and shows the saved data again. */
  cancelar() {
    this.mostrarUtilizador(this.utilizador);
  }

  private mostrarUtilizador(utilizador: User) {
    this.utilizador = utilizador;
    this.perfilForm.reset({
      nome: utilizador?.nome ?? '',
      telefone: utilizador?.telefone ?? '',
      morada: utilizador?.morada ?? '',
    });
  }
}
