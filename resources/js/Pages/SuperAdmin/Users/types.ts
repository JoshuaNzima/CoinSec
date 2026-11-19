export interface Role {
  id: number;
  name: string;
}

export interface Zone {
  id: number;
  name: string;
}

export interface UserRow {
  id: number;
  name: string;
  email: string;
  employee_id?: string;
  phone?: string;
  roles: { id?: number; name: string }[];
  status?: string;
  zone_id?: number | null;
  avatar_url?: string;
  initials?: string;
  zone?: { id: number; name: string } | null;
  created_at?: string;
  updated_at?: string;
  email_verified_at?: string;
}

export interface UserFormValues {
  name: string;
  email: string;
  phone: string;
  employee_id: string;
  role: string;
  status: string;
  zone_id: string | number;
}

export interface UserPaginationLink {
  label: string;
  url: string | null;
  active: boolean;
}

export interface UsersData {
  data: UserRow[];
  current_page?: number;
  last_page?: number;
  from?: number;
  to?: number;
  total?: number;
  links?: UserPaginationLink[];
}
