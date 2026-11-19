import React from 'react';
import Modal from '@/Components/Modal';

export type GuardGrade = {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  base_salary?: number | string;
  overtime_multiplier?: number | string | null;
  allowances?: unknown;
  absence_deduction_per_day?: number | string | null;
};

interface GuardGradesPanelProps {
  grades: GuardGrade[];
  showGradeModal: boolean;
  editingGrade: GuardGrade | null;
  gradeForm: Partial<GuardGrade>;
  loading: Record<string, boolean>;
  errors: Record<string, string>;
  setShowGradeModal: React.Dispatch<React.SetStateAction<boolean>>;
  setGradeForm: React.Dispatch<React.SetStateAction<Partial<GuardGrade>>>;
  openNewGrade: () => void;
  openEditGrade: (grade: GuardGrade) => void;
  submitGrade: (event: React.FormEvent) => void;
  deleteGrade: (grade: GuardGrade) => void;
}

export default function GuardGradesPanel({
  grades,
  showGradeModal,
  editingGrade,
  gradeForm,
  loading,
  errors,
  setShowGradeModal,
  setGradeForm,
  openNewGrade,
  openEditGrade,
  submitGrade,
  deleteGrade,
}: GuardGradesPanelProps) {
  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Guard Grades</h2>
          <button onClick={openNewGrade} className="px-3 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700">
            Add Grade
          </button>
        </div>
        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600 dark:text-gray-300">
                <th className="px-2 py-2">Code</th>
                <th className="px-2 py-2">Name</th>
                <th className="px-2 py-2">Base Salary</th>
                <th className="px-2 py-2">OT</th>
                <th className="px-2 py-2">Absence</th>
                <th className="px-2 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {grades.map((grade) => (
                <tr key={grade.id} className="text-gray-900 dark:text-gray-100">
                  <td className="px-2 py-2">{grade.code}</td>
                  <td className="px-2 py-2">{grade.name}</td>
                  <td className="px-2 py-2">{Number(grade.base_salary ?? 0).toFixed(2)}</td>
                  <td className="px-2 py-2">{Number(grade.overtime_multiplier ?? 1.5).toFixed(2)}</td>
                  <td className="px-2 py-2">{Number(grade.absence_deduction_per_day ?? 0).toFixed(2)}</td>
                  <td className="px-2 py-2 space-x-2">
                    <button
                      onClick={() => openEditGrade(grade)}
                      className="px-3 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteGrade(grade)}
                      disabled={loading[`delete_grade_${grade.id}`]}
                      className="px-3 py-1 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {loading[`delete_grade_${grade.id}`] ? '...' : 'Delete'}
                    </button>
                    {errors[`delete_grade_${grade.id}`] && (
                      <span className="text-xs text-red-600 dark:text-red-400 ml-1">
                        {errors[`delete_grade_${grade.id}`]}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal show={showGradeModal} onClose={() => setShowGradeModal(false)} maxWidth="lg">
        <form onSubmit={submitGrade} className="p-4 sm:p-6 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {editingGrade ? 'Edit Grade' : 'Add Grade'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Code</label>
              <input
                className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                value={gradeForm.code ?? ''}
                onChange={(event) => setGradeForm((form) => ({ ...form, code: event.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
              <input
                className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                value={gradeForm.name ?? ''}
                onChange={(event) => setGradeForm((form) => ({ ...form, name: event.target.value }))}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
              <textarea
                className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                rows={2}
                value={gradeForm.description ?? ''}
                onChange={(event) => setGradeForm((form) => ({ ...form, description: event.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Base Salary</label>
              <input
                type="number"
                step="0.01"
                className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                value={Number(gradeForm.base_salary ?? 0)}
                onChange={(event) => setGradeForm((form) => ({ ...form, base_salary: Number(event.target.value) }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">OT Multiplier</label>
              <input
                type="number"
                step="0.01"
                className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                value={Number(gradeForm.overtime_multiplier ?? 1.5)}
                onChange={(event) =>
                  setGradeForm((form) => ({ ...form, overtime_multiplier: Number(event.target.value) }))
                }
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Absence Deduction/Day
              </label>
              <input
                type="number"
                step="0.01"
                className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                value={Number(gradeForm.absence_deduction_per_day ?? 0)}
                onChange={(event) =>
                  setGradeForm((form) => ({ ...form, absence_deduction_per_day: Number(event.target.value) }))
                }
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Allowances (JSON)</label>
              <textarea
                className="mt-1 w-full rounded-md border-gray-300 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                rows={2}
                value={
                  typeof gradeForm.allowances === 'string'
                    ? gradeForm.allowances
                    : JSON.stringify(gradeForm.allowances ?? [])
                }
                onChange={(event) => setGradeForm((form) => ({ ...form, allowances: event.target.value }))}
              />
            </div>
          </div>
          {errors.grade && <div className="text-sm text-red-600 dark:text-red-400">{errors.grade}</div>}
          <div className="mt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowGradeModal(false)}
              className="px-4 py-2 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading.grade}
              className="px-4 py-2 rounded-md text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading.grade && (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
              )}
              {loading.grade ? (editingGrade ? 'Saving...' : 'Creating...') : editingGrade ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
