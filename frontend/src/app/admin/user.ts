import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';
import { ProfileInput, User } from '../models';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  listar() {
    return this.http.get<User[]>(this.apiUrl);
  }

  aprovar(id: string) {
    return this.http.patch<User>(`${this.apiUrl}/${id}/aprovar`, {});
  }

  verMeu() {
    return this.http.get<User>(`${this.apiUrl}/me`);
  }

  atualizarMeu(dados: ProfileInput) {
    return this.http.patch<User>(`${this.apiUrl}/me`, dados);
  }
}
