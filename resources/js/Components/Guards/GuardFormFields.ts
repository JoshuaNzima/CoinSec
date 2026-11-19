import type { ChangeEvent } from 'react';
import type { GuardFormData } from '@/types/guards';

export type GuardFormTextField =
  | {
      [K in keyof GuardFormData]-?: string extends GuardFormData[K] ? K : never;
    }[keyof GuardFormData]
  | 'guard_type';

export type GuardPhoneField = 'phone' | 'spouse_phone' | 'next_of_kin_phone' | 'emergency_contact_phone';

export type GuardFormFieldChange = (
  field: GuardFormTextField,
) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;

export interface GuardFormFieldProps {
  data: GuardFormData;
  errors: Record<string, string>;
  handleChange: GuardFormFieldChange;
  set: <K extends keyof GuardFormData>(field: K, value: GuardFormData[K]) => void;
  error: (field: string) => string | undefined;
  openDatePicker?: (field: 'date_of_birth' | 'hire_date') => void;
  onPhoneChange?: (field: GuardPhoneField, event: ChangeEvent<HTMLInputElement>) => void;
  onIdChange?: (event: ChangeEvent<HTMLInputElement>) => void;
}
