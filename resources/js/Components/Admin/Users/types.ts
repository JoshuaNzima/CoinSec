export interface Role {
  id: number;
  name: string;
}

export interface Zone {
  id: number;
  name: string;
}

export interface Client {
  id: number;
  name: string;
}

export interface CreateUserForm {
  name: string;
  email: string;
  phone?: string;
  employee_id?: string;
  role?: string;
  zone_id?: number | null | '';
  status: 'active' | 'inactive';
  client_id?: number | null | '';
  client_role?: 'primary' | 'contact' | 'viewer';
}

export interface EditUserForm {
  name: string;
  email: string;
  phone?: string;
  employee_id?: string;
  role: string;
  status: string;
  zone_id: number | null | '';
  client_id?: number | null | '';
  client_role?: 'primary' | 'contact' | 'viewer';
}

export type SetFormData<T> = <K extends keyof T>(key: K, value: T[K]) => void;
