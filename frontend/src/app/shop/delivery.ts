import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';
import { ApiMessage, DeliveryMethod, DeliveryMethodInput, Order } from '../models';

@Injectable({
  providedIn: 'root',
})
export class DeliveryService {
  private apiUrl = `${environment.apiUrl}/deliveries`;

  constructor(private http: HttpClient) {}

  listarMetodos() {
    return this.http.get<DeliveryMethod[]>(this.apiUrl);
  }

  listarDisponiveis() {
    return this.http.get<Order[]>(`${this.apiUrl}/disponiveis`);
  }

  aceitar(id: string) {
    return this.http.patch<Order>(`${this.apiUrl}/${id}/aceitar`, {});
  }

  entregar(id: string) {
    return this.http.patch<Order>(`${this.apiUrl}/${id}/entregar`, {});
  }

  criar(dados: DeliveryMethodInput) {
    return this.http.post<DeliveryMethod>(this.apiUrl, dados);
  }

  editar(id: string, dados: Partial<DeliveryMethodInput>) {
    return this.http.put<DeliveryMethod>(`${this.apiUrl}/${id}`, dados);
  }

  apagar(id: string) {
    return this.http.delete<ApiMessage>(`${this.apiUrl}/${id}`);
  }

  verMinhaAtual() {
    return this.http.get<Order | null>(`${this.apiUrl}/minha-atual`);
  }
}
