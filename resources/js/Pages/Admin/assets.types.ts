import type { PageProps } from '@/types';

export interface AssetPaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

export interface AssetPaginated<T> {
  data: T[];
  links: AssetPaginationLink[];
  meta: {
    last_page: number;
  };
}

export interface AssetVehicleOption {
  id: number;
  tag: string;
  make?: string | null;
  model?: string | null;
}

export interface AssetLogVehicle {
  id: number;
  tag: string;
  name?: string;
}

export interface AssetUserOption {
  id: number;
  name: string;
}

export interface AssetFuelLog {
  id: number;
  date: string | null;
  liters: string | number;
  cost: number | string | null;
  odometer: number | null;
  vendor: string | null;
  vehicle?: AssetLogVehicle | null;
}

export interface AssetMaintenanceLog {
  id: number;
  date: string | null;
  type: string | null;
  vendor: string | null;
  cost: number | string | null;
  down_time_hours: number | null;
  vehicle?: AssetLogVehicle | null;
}

export interface AssetUtilizationLog {
  id: number;
  date: string | null;
  hours: number | string | null;
  kilometers: number | null;
  shift: string | null;
  site: string | null;
  vehicle?: AssetLogVehicle | null;
}

export type AssetLogPageProps<T> = PageProps & {
  logs?: AssetPaginated<T> | T[];
  vehicles?: AssetVehicleOption[];
  filters?: { vehicle_id?: number; perPage?: number };
};
