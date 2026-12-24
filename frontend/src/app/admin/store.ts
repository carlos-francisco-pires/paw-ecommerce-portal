import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';
import { Store } from '../models';

@Injectable({
  providedIn: 'root',
})
export class StoreService {
  private apiUrl = `${environment.apiUrl}/store`;

  constructor(private http: HttpClient) {}

  ver() {
    return this.http.get<Store>(this.apiUrl);
  }

  atualizar(dados: FormData) {
    return this.http.put<Store>(this.apiUrl, dados);
  }
}
