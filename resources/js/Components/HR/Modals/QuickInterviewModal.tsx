import { useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { ModalForm } from './ModalForm';
import { safeRoute } from '@/utils/route';

interface InterviewApplication {
  id: number;
  candidate_name: string;
  job?: { title: string } | null;
}

interface InterviewFormData {
  job_application_id: string;
  scheduled_at: string;
  interviewer_id: string;
  mode: 'in_person' | 'phone' | 'video';
  location_or_link: string;
  notes: string;
}

interface QuickInterviewModalProps {
  open: boolean;
  onClose: () => void;
  applications: InterviewApplication[];
}

export function QuickInterviewModal({ open, onClose, applications }: QuickInterviewModalProps) {
  const form = useForm<InterviewFormData>({
    job_application_id: '',
    scheduled_at: '',
    interviewer_id: '',
    mode: 'in_person',
    location_or_link: '',
    notes: '',
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    form.post(safeRoute('hr.interviews.store'), { onSuccess: onClose });
  };

  return (
    <ModalForm open={open} onClose={onClose} title="Schedule Interview">
      <form className="grid grid-cols-1 gap-3" onSubmit={submit}>
        <div>
          <label className="block text-sm font-medium">Application</label>
          <select
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            value={form.data.job_application_id}
            onChange={(event) => form.setData('job_application_id', event.target.value)}
          >
            <option value="">Select application…</option>
            {applications.map((application) => (
              <option key={application.id} value={application.id}>
                {application.candidate_name}
                {application.job?.title ? ` • ${application.job.title}` : ''}
              </option>
            ))}
          </select>
          {form.errors.job_application_id && (
            <p className="text-xs text-red-600 mt-1">{form.errors.job_application_id}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium">When</label>
          <input
            type="datetime-local"
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            value={form.data.scheduled_at}
            onChange={(event) => form.setData('scheduled_at', event.target.value)}
          />
          {form.errors.scheduled_at && <p className="text-xs text-red-600 mt-1">{form.errors.scheduled_at}</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium">Mode</label>
            <select
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.mode}
              onChange={(event) => form.setData('mode', event.target.value as InterviewFormData['mode'])}
            >
              <option value="in_person">In person</option>
              <option value="phone">Phone</option>
              <option value="video">Video</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Location/Link</label>
            <input
              className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
              value={form.data.location_or_link}
              onChange={(event) => form.setData('location_or_link', event.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">Notes</label>
          <textarea
            className="w-full border rounded-md p-2 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-100"
            rows={3}
            value={form.data.notes}
            onChange={(event) => form.setData('notes', event.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700"
            disabled={form.processing}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={form.processing}
            className="px-4 py-2 text-sm rounded-md bg-rose-600 text-white hover:bg-rose-700"
          >
            {form.processing ? 'Saving…' : 'Schedule'}
          </button>
        </div>
      </form>
    </ModalForm>
  );
}
