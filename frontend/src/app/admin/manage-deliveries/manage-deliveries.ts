import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { DeliveryService } from '../../shop/delivery';
import { DELIVERY_METHOD_LABELS } from '../../shared/labels';
import { NotificationService } from '../../core/notification.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { DeliveryMethod, DeliveryMethodName } from '../../models';

@Component({
  selector: 'app-manage-deliveries',
  standalone: false,
  styleUrl: './manage-deliveries.css',
  templateUrl: './manage-deliveries.html',
})
export class ManageDeliveries implements OnInit {
  readonly metodos = signal<DeliveryMethod[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal('');
  readonly metodoEmEdicao = signal<DeliveryMethod | null>(null);
  tiposMetodo = Object.keys(DELIVERY_METHOD_LABELS);

  metodoForm = new FormGroup({
    nome: new FormControl<DeliveryMethodName | null>(null, [Validators.required]),
    custo: new FormControl<number | null>(null, [Validators.required]),
  });

  constructor(
    private deliveryService: DeliveryService,
    private notification: NotificationService,
    private confirmDialog: ConfirmDialogService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);
    this.deliveryService.listarMetodos().subscribe({
      next: (resposta) => {
        this.metodos.set(resposta);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar métodos de entrega', err);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
    });
  }

  guardar() {
    if (this.metodoForm.invalid) {
      return;
    }

    if (this.metodoEmEdicao()) {
      this.deliveryService
        .editar(this.metodoEmEdicao()._id, this.metodoForm.getRawValue())
        .subscribe({
          next: () => {
            this.cancelarEdicao();
            this.carregar();
          },
          error: (err) => {
            this.erro.set(err.error?.message || 'Erro ao editar método de entrega');
            this.cdr.detectChanges();
          },
        });
    } else {
      this.deliveryService.criar(this.metodoForm.getRawValue()).subscribe({
        next: () => {
          this.metodoForm.reset();
          this.carregar();
        },
        error: (err) => {
          this.erro.set(err.error?.message || 'Erro ao criar método de entrega');
          this.cdr.detectChanges();
        },
      });
    }
  }

  editar(metodo: DeliveryMethod) {
    this.metodoEmEdicao.set(metodo);
    this.metodoForm.patchValue({ nome: metodo.nome, custo: metodo.custo });
  }

  cancelarEdicao() {
    this.metodoEmEdicao.set(null);
    this.metodoForm.reset();
  }

  // Inactive methods are hidden from the checkout but stay linked to old orders
  alternarAtivo(metodo: DeliveryMethod) {
    const ativo = metodo.ativo === false;
    this.deliveryService.editar(metodo._id, { ativo }).subscribe({
      next: () => {
        this.notification.success(
          ativo ? 'Método de entrega ativado' : 'Método de entrega desativado',
        );
        this.carregar();
      },
      error: (err) => {
        this.notification.error(
          err.error?.message || 'Erro ao alterar o estado do método de entrega',
        );
      },
    });
  }

  apagar(id: string) {
    this.confirmDialog
      .ask({
        title: 'Apagar método de entrega',
        message:
          'Tens a certeza que queres apagar este método de entrega? Esta ação não pode ser desfeita.',
        confirmText: 'Apagar',
      })
      .subscribe((confirmado) => {
        if (!confirmado) return;

        this.deliveryService.apagar(id).subscribe({
          next: () => {
            this.notification.success('Método de entrega apagado');
            this.carregar();
          },
          error: (err) => {
            this.notification.error(err.error?.message || 'Erro ao apagar método de entrega');
          },
        });
      });
  }
}
