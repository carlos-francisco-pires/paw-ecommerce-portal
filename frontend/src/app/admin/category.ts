import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';
import { ApiMessage, Category, CategoryInput } from '../models';

@Injectable({
  providedIn: 'root',
})
export class CategoryService {
  private apiUrl = `${environment.apiUrl}/categories`;

  constructor(private http: HttpClient) {}

  listar() {
    return this.http.get<Category[]>(this.apiUrl);
  }

  verUma(id: string) {
    return this.http.get<Category>(`${this.apiUrl}/${id}`);
  }

  criar(dados: CategoryInput) {
    return this.http.post<Category>(this.apiUrl, dados);
  }

  editar(id: string, dados: CategoryInput) {
    return this.http.put<Category>(`${this.apiUrl}/${id}`, dados);
  }

  apagar(id: string) {
    return this.http.delete<ApiMessage>(`${this.apiUrl}/${id}`);
  }
}
