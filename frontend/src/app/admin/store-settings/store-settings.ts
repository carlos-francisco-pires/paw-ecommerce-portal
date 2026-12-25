import { Component, OnInit, ChangeDetectorRef, signal } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { StoreService } from '../store';

@Component({
  selector: 'app-store-settings',
  standalone: false,
  styleUrl: './store-settings.css',
  templateUrl: './store-settings.html',
})
export class StoreSettings implements OnInit {
  readonly carregando = signal(true);
  readonly sucesso = signal(false);
  readonly erro = signal('');
  readonly logotipoAtual = signal('');
  logotipoSelecionado: File | null = null;

  storeForm = new FormGroup({
    nome: new FormControl('', [Validators.required]),
    horarioFuncionamento: new FormControl(''),
  });

  constructor(
    private storeService: StoreService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.storeService.ver().subscribe({
      next: (resposta) => {
        if (resposta) {
          this.storeForm.patchValue({
            nome: resposta.nome,
            horarioFuncionamento: resposta.horarioFuncionamento,
          });
          this.logotipoAtual.set(resposta.logotipo || '');
        }
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar dados da loja', err);
        this.carregando.set(false);
        this.cdr.detectChanges();
      },
    });
  }

  aoEscolherLogotipo(evento: Event) {
    const input = evento.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.logotipoSelecionado = input.files[0];
    }
  }

  guardar() {
    if (this.storeForm.invalid) {
      return;
    }

    // Clear a previous upload error before trying again
    this.erro.set('');

    const dados = new FormData();
    dados.append('nome', this.storeForm.value.nome!);
    dados.append('horarioFuncionamento', this.storeForm.value.horarioFuncionamento || '');

    if (this.logotipoSelecionado) {
      dados.append('logotipo', this.logotipoSelecionado);
    }

    this.storeService.atualizar(dados).subscribe({
      next: (resposta) => {
        this.sucesso.set(true);
        this.logotipoAtual.set(resposta.logotipo || this.logotipoAtual());
        this.logotipoSelecionado = null;
        this.cdr.detectChanges();

        setTimeout(() => {
          this.sucesso.set(false);
          this.cdr.detectChanges();
        }, 2000);
      },
      error: (err) => {
        this.erro.set(err.error?.message || 'Erro ao guardar dados da loja');
        this.cdr.detectChanges();
      },
    });
  }
}
