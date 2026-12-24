import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';
import { AdminDashboard, CourierDashboard, CustomerDashboard, StoreDashboard } from '../models';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private apiUrl = `${environment.apiUrl}/dashboard`;

  constructor(private http: HttpClient) {}

  verCliente() {
    return this.http.get<CustomerDashboard>(`${this.apiUrl}/cliente`);
  }

  verLoja() {
    return this.http.get<StoreDashboard>(`${this.apiUrl}/loja`);
  }

  verEstafeta() {
    return this.http.get<CourierDashboard>(`${this.apiUrl}/estafeta`);
  }

  verAdmin() {
    return this.http.get<AdminDashboard>(`${this.apiUrl}/admin`);
  }
}
