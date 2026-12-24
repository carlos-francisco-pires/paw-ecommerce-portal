import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { CategoryService } from '../category';
import { NotificationService } from '../../core/notification.service';
import { ConfirmDialogService } from '../../shared/confirm-dialog/confirm-dialog.service';
import { Category } from '../../models';

@Component({
  selector: 'app-manage-categories',
  standalone: false,
  styleUrl: './manage-categories.css',
  templateUrl: './manage-categories.html',
})
export class ManageCategories implements OnInit {
  categorias: Category[] = [];
  carregando = true;
  erro = '';
  categoriaEmEdicao: Category | null = null;

  categoriaForm = new FormGroup({
    nome: new FormControl('', [Validators.required]),
  });

  constructor(
    private categoryService: CategoryService,
    private notification: NotificationService,
    private confirmDialog: ConfirmDialogService,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.carregando = true;
    this.categoryService.listar().subscribe({
      next: (resposta) => {
        this.categorias = resposta;
        this.carregando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Erro ao carregar categorias', err);
        this.carregando = false;
        this.cdr.detectChanges();
      },
    });
  }

  guardar() {
    if (this.categoriaForm.invalid) {
      return;
    }

    if (this.categoriaEmEdicao) {
      this.categoryService.editar(this.categoriaEmEdicao._id, this.categoriaForm.getRawValue()).subscribe({
        next: () => {
          this.cancelarEdicao();
          this.carregar();
        },
        error: (err) => {
          this.erro = err.error?.message || 'Erro ao editar categoria';
          this.cdr.detectChanges();
        },
      });
    } else {
      this.categoryService.criar(this.categoriaForm.getRawValue()).subscribe({
        next: () => {
          this.categoriaForm.reset();
          this.carregar();
        },
        error: (err) => {
          this.erro = err.error?.message || 'Erro ao criar categoria';
          this.cdr.detectChanges();
        },
      });
    }
  }

  editar(categoria: Category) {
    this.categoriaEmEdicao = categoria;
    this.categoriaForm.patchValue({ nome: categoria.nome });
  }

  cancelarEdicao() {
    this.categoriaEmEdicao = null;
    this.categoriaForm.reset();
  }

  apagar(id: string) {
    this.confirmDialog
      .ask({
        title: 'Apagar categoria',
        message:
          'Tens a certeza que queres apagar esta categoria? Esta ação não pode ser desfeita.',
        confirmText: 'Apagar',
      })
      .subscribe((confirmado) => {
        if (!confirmado) return;

        this.categoryService.apagar(id).subscribe({
          next: () => {
            this.notification.success('Categoria apagada');
            this.carregar();
          },
          error: (err) => {
            this.notification.error(err.error?.message || 'Erro ao apagar categoria');
          },
        });
      });
  }
}
