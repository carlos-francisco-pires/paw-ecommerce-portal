import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { UserService } from '../user';
import { NotificationService } from '../../core/notification.service';
import { User } from '../../models';

@Component({
  selector: 'app-manage-users',
  standalone: false,
  styleUrl: './manage-users.css',
  templateUrl: './manage-users.html',
})
export class ManageUsers implements OnInit {
  readonly utilizadores = signal<User[]>([]);
  readonly carregando = signal(true);

  constructor(
    private userService: UserService,
    private notification: NotificationService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.userService.listar().subscribe({
      next: (resposta) => {
        this.utilizadores.set(resposta);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar utilizadores', err);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
    });
  }

  aprovar(id: string) {
    this.userService.aprovar(id).subscribe({
      next: () => {
        this.notification.success('Estafeta aprovado');
        this.carregar();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Erro ao aprovar estafeta');
      },
    });
  }
}
