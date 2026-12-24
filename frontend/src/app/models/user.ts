import { MongoDocument } from './common';

export type Role = 'cliente' | 'loja' | 'estafeta' | 'admin';

// A user as returned by /api/users (the password is never sent)
export interface User extends MongoDocument {
  nome: string;
  email: string;
  morada: string;
  telefone: string;
  role: Role;
  aprovado?: boolean;
}

// Short user data sent with the token and populated in orders
export interface UserSummary {
  id?: string;
  _id?: string;
  nome: string;
  email: string;
  role?: Role;
  aprovado?: boolean;
}

export interface ProfileInput {
  nome: string;
  telefone: string;
  morada: string;
}

export interface RegisterInput extends ProfileInput {
  email: string;
  password: string;
  role: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface ChangePasswordInput {
  passwordAtual: string;
  novaPassword: string;
}

// POST /api/auth/login and /register (couriers waiting for approval get no token)
export interface AuthResponse {
  token?: string;
  user: UserSummary;
  message?: string;
  aguardaAprovacao?: boolean;
}
