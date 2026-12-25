import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { DeliveryService } from '../../shop/delivery';
import { NotificationService } from '../../core/notification.service';
import { Order } from '../../models';

@Component({
  selector: 'app-my-deliveries',
  standalone: false,
  styleUrl: './my-deliveries.css',
  templateUrl: './my-deliveries.html',
})
export class MyDeliveries implements OnInit {
  readonly disponiveis = signal<Order[]>([]);
  readonly entregaAtual = signal<Order | null>(null);
  readonly carregando = signal(true);

  constructor(
    private delivery: DeliveryService,
    private notification: NotificationService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.carregando.set(true);

    this.delivery.verMinhaAtual().subscribe({
      next: (resposta) => {
        this.entregaAtual.set(resposta);
        this.carregarDisponiveis();
      },
      error: (err) => {
        console.error('Erro ao carregar entrega atual', err);
        this.carregarDisponiveis();
      },
    });
  }

  carregarDisponiveis() {
    this.delivery.listarDisponiveis().subscribe({
      next: (resposta) => {
        this.disponiveis.set(resposta);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar entregas disponíveis', err);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
    });
  }

  aceitar(id: string) {
    this.delivery.aceitar(id).subscribe({
      next: () => {
        this.notification.success('Entrega aceite');
        this.carregar();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Não foi possível aceitar a entrega');
      },
    });
  }

  entregar(id: string) {
    this.delivery.entregar(id).subscribe({
      next: () => {
        this.notification.success('Entrega marcada como entregue');
        this.carregar();
      },
      error: (err) => {
        this.notification.error(err.error?.message || 'Não foi possível marcar como entregue');
      },
    });
  }
}
