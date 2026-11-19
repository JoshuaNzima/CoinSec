import type React from 'react';
import type { useNotification } from '@/Providers/NotificationProvider';

export interface Guard {
  id: number;
  name: string;
  employee_id: string;
  phone?: string;
  status?: string;
  supervisor?: { id: number; name: string } | null;
  is_profile_complete?: boolean;
  site?: { id: number; name: string; client?: { name: string } } | null;
  notes?: string;
}

export interface GuardPageLink {
  url: string | null;
  label: string;
  active?: boolean;
}

export interface GuardPageData {
  data: Guard[];
  current_page?: number;
  last_page?: number;
  total?: number;
  links?: GuardPageLink[];
}

export interface GuardDirectoryListsProps {
  view: string;
  guards: GuardPageData;
  inactiveGuards?: GuardPageData;
  can: { suspend: boolean; dismiss: boolean; reinstate: boolean };
  selectedGuardIds: number[];
  processingId: number | null;
  setProcessingId: React.Dispatch<React.SetStateAction<number | null>>;
  toggleGuardSelected: (id: number) => void;
  toggleSelectAll: () => void;
  getInitials: (name: string) => string;
  getStatusColor: (status?: string) => string;
  openDetails: (id: number) => void;
  openEdit: (id: number) => void;
  openAssign: (id: number) => void;
  openPromote: (id: number) => void;
  setSelectedSupervisorId: React.Dispatch<React.SetStateAction<string>>;
  setShowSupervisor: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedGuardIds: React.Dispatch<React.SetStateAction<number[]>>;
  openReason: (title: string, message: string, submit: (reason: string) => void) => void;
  openConfirm: (title: string, message: string, action: () => void) => void;
  push: ReturnType<typeof useNotification>['push'];
}
