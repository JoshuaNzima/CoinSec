import React, { ChangeEvent, FormEvent, useCallback, useRef, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { GuardFormData } from '@/types/guards';
import GuardIdentityFields from '@/Components/Guards/GuardIdentityFields';
import GuardPersonalFields from '@/Components/Guards/GuardPersonalFields';
import GuardEmploymentFields from '@/Components/Guards/GuardEmploymentFields';
import GuardPhotoUpload from '@/Components/Guards/GuardPhotoUpload';
import type { GuardFormFieldChange, GuardFormTextField, GuardPhoneField } from '@/Components/Guards/GuardFormFields';

interface Supervisor {
  id: number;
  name: string;
}

interface GuardFormProps {
  initialData: Partial<GuardFormData> & { photo_url?: string };
  supervisors: Supervisor[];
  payrollGroups?: Record<
    string,
    {
      label: string;
      base_salary: number;
      is_position: boolean;
      hierarchy?: string | null;
      level?: number | null;
    }
  >;
  canManagePayrollGroup?: boolean;
  onSubmit: (data: FormData) => void;
  canAssignSupervisor: boolean;
  processing?: boolean;
  errors?: Record<string, string>;
  hideCancel?: boolean;
  onCancel?: () => void;
}

export default function GuardForm({
  initialData,
  supervisors,
  payrollGroups = {},
  canManagePayrollGroup = false,
  onSubmit,
  canAssignSupervisor,
  processing = false,
  errors = {},
  hideCancel = false,
  onCancel,
}: GuardFormProps) {
  const normalizeDateInput = (input: string): string => {
    if (!input) return '';
    const s = String(input).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
    const sl = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (sl) {
      const dd = sl[1].padStart(2, '0');
      const mm = sl[2].padStart(2, '0');
      const yyyy = sl[3];
      return `${yyyy}-${mm}-${dd}`;
    }
    return '';
  };

  const formInitialData = { ...initialData };
  delete formInitialData.guard_grade_id;

  const { data, setData } = useForm<GuardFormData>({
    ...formInitialData,
    employee_id: initialData.employee_id || '',
    name: initialData.name || '',
    phone: initialData.phone || '',
    email: initialData.email || '',
    address: initialData.address || '',
    residence_address: initialData.residence_address || '',
    residence_city: initialData.residence_city || '',
    residence_district: initialData.residence_district || '',
    id_number: initialData.id_number || '',
    date_of_birth: normalizeDateInput(initialData.date_of_birth || ''),
    gender: initialData.gender || '',
    marital_status: initialData.marital_status || '',
    spouse_name: initialData.spouse_name || '',
    spouse_phone: initialData.spouse_phone || '',
    emergency_contact_name: initialData.emergency_contact_name || '',
    emergency_contact_phone: initialData.emergency_contact_phone || '',
    next_of_kin_name: initialData.next_of_kin_name || '',
    next_of_kin_relationship: initialData.next_of_kin_relationship || '',
    next_of_kin_phone: initialData.next_of_kin_phone || '',
    supervisor_id: initialData.supervisor_id || '',
    hire_date: normalizeDateInput(initialData.hire_date || ''),
    guard_type: initialData.guard_type || 'permanent',
    home_village: initialData.home_village || '',
    home_ta: initialData.home_ta || '',
    home_district: initialData.home_district || '',
    education_level: initialData.education_level || '',
    qualifications: initialData.qualifications || '',
    languages: initialData.languages || '',
    dependents_count: initialData.dependents_count || '',
    children_names: initialData.children_names || '',
    notes: initialData.notes || '',
    status: initialData.status || 'active',
    position: initialData.position || 'guard',
    position_paygroup: initialData.position_paygroup || '',
    payroll_group: initialData.payroll_group || Object.keys(payrollGroups)[0] || '',
    default_off_day: initialData.default_off_day ?? null,
  });

  const [clientErrors, setClientErrors] = React.useState<Record<string, string>>({});
  const [submitted, setSubmitted] = React.useState(false);

  const set = useCallback(
    <K extends keyof GuardFormData>(field: K, value: GuardFormData[K]) => {
      setData((previous) => ({ ...previous, [field]: value }));
    },
    [setData],
  );
  const hiddenDateRef = useRef<HTMLInputElement>(null);
  const activeDateField = useRef<'date_of_birth' | 'hire_date' | null>(null);

  // Opens the hidden native datepicker on calendar icon click
  const openDatePicker = useCallback(
    (field: 'date_of_birth' | 'hire_date') => {
      activeDateField.current = field;
      if (hiddenDateRef.current) {
        const value = data[field as keyof GuardFormData];
        hiddenDateRef.current.value = typeof value === 'string' ? value : '';
        hiddenDateRef.current.showPicker?.();
        hiddenDateRef.current.focus();
      }
    },
    [data],
  );

  // When user picks a date from the native picker, format it dd/mm/yyyy
  const handleHiddenDateChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value; // yyyy-mm-dd
      if (!raw) return;
      const parts = raw.split('-');
      if (parts.length === 3) {
        const formatted = `${parts[2]}/${parts[1]}/${parts[0]}`;
        const field = activeDateField.current;
        if (field) {
          set(field, formatted);
          setClientErrors((prev) => {
            const { [field]: _omit, ...rest } = prev;
            return rest;
          });
        }
      }
    },
    [set],
  );

  const handleChange: GuardFormFieldChange =
    (field: GuardFormTextField) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      set(field, e.target.value);
      if (clientErrors[field]) {
        setClientErrors((prev) => {
          const { [field]: _omit, ...rest } = prev;
          return rest;
        });
      }
    };
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(initialData.photo_url || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emergencyTouched = useRef(false);
  const err = (k: string) => errors?.[k] || clientErrors[k];
  const fieldProps = { data, errors, handleChange, set, error: err, openDatePicker };

  // Strip non-digit/+ chars for phone input
  const cleanPhone = (value: string): string => value.replace(/[^0-9+]/g, '');

  // Client-side phone validation
  const validatePhone = (value: string): string | null => {
    const digits = value.replace(/\D/g, '');
    if (digits.length === 0) return null; // empty = valid (optional field)
    if (value.startsWith('0') && digits.length < 10) return 'Must be at least 10 digits when starting with 0';
    return null;
  };

  const handlePhoneChange = (field: GuardPhoneField, e: ChangeEvent<HTMLInputElement>) => {
    const cleaned = cleanPhone(e.target.value);
    set(field, cleaned);
    const phoneErr = validatePhone(cleaned);
    if (phoneErr) {
      setClientErrors((prev) => ({ ...prev, [field]: phoneErr }));
    } else if (clientErrors[field]) {
      setClientErrors((prev) => {
        const { [field]: _omit, ...rest } = prev;
        return rest;
      });
    }
  };

  const handleIdChange = (e: ChangeEvent<HTMLInputElement>) => {
    set('id_number', e.target.value.toUpperCase());
    if (clientErrors.id_number) {
      setClientErrors((prev) => {
        const { id_number: _omit, ...rest } = prev;
        return rest;
      });
    }
  };

  // Auto-fill emergency contact: prioritize the pair (spouse/next of kin) that has a phone
  // Continues syncing as long as user hasn't manually touched an emergency field
  React.useEffect(() => {
    if (emergencyTouched.current) return;
    const nokPhone = (data.next_of_kin_phone as string)?.trim();
    const spousePhone = (data.spouse_phone as string)?.trim();
    let name = '';
    let phone = '';
    if (nokPhone) {
      name = (data.next_of_kin_name as string)?.trim() || '';
      phone = nokPhone;
    } else if (spousePhone) {
      name = (data.spouse_name as string)?.trim() || '';
      phone = spousePhone;
    } else {
      name = (data.next_of_kin_name as string)?.trim() || (data.spouse_name as string)?.trim() || '';
    }
    if (name) {
      set('emergency_contact_name', name);
    }
    if (phone) {
      set('emergency_contact_phone', phone);
    }
  }, [data.next_of_kin_name, data.next_of_kin_phone, data.spouse_name, data.spouse_phone, set]);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setClientErrors((prev) => ({ ...prev, photo: 'Photo must be less than 5MB' }));
        return;
      }
      if (!file.type.startsWith('image/')) {
        setClientErrors((prev) => ({ ...prev, photo: 'File must be an image' }));
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
      setClientErrors((prev) => {
        const { photo: _omit, ...rest } = prev;
        return rest;
      });
    }
  };

  const removePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const missingProfileFields = React.useMemo(() => {
    const missing: string[] = [];
    if (!String(data.id_number || '').trim()) missing.push('ID Number');
    if (!String(data.emergency_contact_name || '').trim()) missing.push('Emergency Contact Name');
    if (!String(data.emergency_contact_phone || '').trim()) missing.push('Emergency Contact Phone');
    return missing;
  }, [data.id_number, data.emergency_contact_name, data.emergency_contact_phone]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const local: Record<string, string> = {};
    if (!String(data.name || '').trim()) local.name = 'Full Name is required';
    if (!String(data.phone || '').trim()) local.phone = 'Phone is required';
    if (!String(data.date_of_birth || '').trim()) local.date_of_birth = 'Date of Birth is required';
    if (!String(data.gender || '').trim()) local.gender = 'Gender is required';
    if (!String(data.guard_type || '').trim()) local.guard_type = 'Guard Type is required';
    if (!String(data.status || '').trim()) local.status = 'Status is required';

    setClientErrors(local);
    if (Object.keys(local).length > 0) return;

    const normalizeDate = (input: string): string => {
      const s = input.trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (m) {
        const dd = m[1].padStart(2, '0');
        const mm = m[2].padStart(2, '0');
        const yyyy = m[3];
        return `${yyyy}-${mm}-${dd}`;
      }
      return s;
    };
    const toArray = (val: unknown): string[] => {
      if (Array.isArray(val) && val.every((item: unknown) => typeof item === 'string')) return val;
      if (typeof val === 'string') {
        try {
          const parsed: unknown = JSON.parse(val);
          if (Array.isArray(parsed)) {
            const strings = parsed.filter((item): item is string => typeof item === 'string');
            if (strings.length === parsed.length) return strings;
          }
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }
        return val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      return [];
    };

    // Build FormData for file upload support
    const formData = new FormData();
    const entries: [string, unknown][] = Object.entries(data).filter(
      ([key]) => key !== 'payroll_group' || canManagePayrollGroup,
    );
    for (const [key, value] of entries) {
      if (value === null || value === undefined) continue;
      if (key === 'date_of_birth' || key === 'hire_date') {
        const normalized = normalizeDate(typeof value === 'string' ? value : String(value));
        formData.append(key, normalized);
      } else if (key === 'qualifications' || key === 'languages') {
        const arr = toArray(value);
        formData.append(key, JSON.stringify(arr));
      } else if (typeof value === 'boolean') {
        formData.append(key, value ? '1' : '0');
      } else if (typeof value === 'number') {
        formData.append(key, String(value));
      } else if (value instanceof Blob) {
        formData.append(key, value);
      } else {
        formData.append(key, String(value));
      }
    }

    // Add photo file if selected
    if (photoFile) {
      formData.append('photo', photoFile);
    }

    // Add _method for PUT requests if editing
    if (initialData.id) {
      formData.append('_method', 'PUT');
    }

    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {missingProfileFields.length > 0 && (
        <div className="rounded-lg border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-900/20 px-4 py-3">
          <div className="text-sm font-semibold text-yellow-900 dark:text-yellow-100">Profile incomplete</div>
          <div className="mt-1 text-sm text-yellow-800 dark:text-yellow-200">
            Please add:
            <span className="font-medium"> {missingProfileFields.join(', ')}</span>
          </div>
        </div>
      )}

      <GuardPhotoUpload
        preview={photoPreview}
        error={err('photo')}
        inputRef={fileInputRef}
        onChange={handlePhotoChange}
        onRemove={removePhoto}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GuardIdentityFields
          {...fieldProps}
          supervisors={supervisors}
          canAssignSupervisor={canAssignSupervisor}
          onIdChange={handleIdChange}
          onPhoneChange={handlePhoneChange}
        />
        <GuardPersonalFields
          {...fieldProps}
          onPhoneChange={handlePhoneChange}
          onEmergencyNameChange={(event) => {
            emergencyTouched.current = true;
            handleChange('emergency_contact_name')(event);
          }}
          onEmergencyPhoneChange={(event) => {
            emergencyTouched.current = true;
            handlePhoneChange('emergency_contact_phone', event);
          }}
        />
        <GuardEmploymentFields
          {...fieldProps}
          payrollGroups={payrollGroups}
          canManagePayrollGroup={canManagePayrollGroup}
          currentPositionPaygroup={String(initialData.position_paygroup || '')}
        />
      </div>

      {/* Hidden native date input for the calendar picker */}
      <input
        ref={hiddenDateRef}
        type="date"
        onChange={handleHiddenDateChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />

      <div className="flex gap-4">
        <button
          type="submit"
          disabled={processing}
          className="flex-1 px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold"
        >
          {processing ? 'Saving...' : 'Save'}
        </button>
        {!hideCancel && (
          <button
            type="button"
            onClick={() => (onCancel ? onCancel() : window.history.back())}
            className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-bold"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
