import IconMapper from '@/Components/IconMapper';
import type { GuardFormFieldProps } from './GuardFormFields';

interface GuardEmploymentFieldsProps extends GuardFormFieldProps {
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
  currentPositionPaygroup?: string;
}

export default function GuardEmploymentFields({
  data,
  errors,
  handleChange,
  set,
  error,
  openDatePicker,
  payrollGroups = {},
  canManagePayrollGroup = false,
  currentPositionPaygroup = '',
}: GuardEmploymentFieldsProps) {
  const positionGroups = Object.entries(payrollGroups).filter(([, group]) => group.is_position);
  const selectedPositionKey = data.position_paygroup || '';
  const currentPosition = payrollGroups[currentPositionPaygroup];
  const selectedPosition = payrollGroups[selectedPositionKey];
  const movementLabel =
    selectedPositionKey === currentPositionPaygroup
      ? null
      : !currentPosition && selectedPosition
        ? 'Position assignment'
        : currentPosition && !selectedPosition
          ? 'Position removal'
          : currentPosition?.hierarchy !== selectedPosition?.hierarchy
            ? 'Parallel hierarchy move'
            : (selectedPosition?.level ?? 0) > (currentPosition?.level ?? 0)
              ? 'Promotion'
              : (selectedPosition?.level ?? 0) < (currentPosition?.level ?? 0)
                ? 'Demotion'
                : 'Lateral move';

  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Hire Date</label>
        <div className="relative">
          <input
            type="text"
            value={data.hire_date || ''}
            onChange={handleChange('hire_date')}
            placeholder="dd/mm/yyyy"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          />
          <button
            type="button"
            onClick={() => openDatePicker?.('hire_date')}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-red-600 transition-colors"
            title="Pick date"
          >
            <IconMapper name="Calendar" size={18} />
          </button>
        </div>
        {errors.hire_date && <p className="text-red-600 text-sm mt-1">{errors.hire_date}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {canManagePayrollGroup ? 'Position paygroup' : 'Position'}
        </label>
        <select
          value={data.position_paygroup || ''}
          onChange={handleChange('position_paygroup')}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('position_paygroup') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
        >
          <option value="">No position paygroup</option>
          {positionGroups.map(([key, group]) => (
            <option key={key} value={key}>
              {group.label}
              {group.hierarchy && group.level ? ` — ${group.hierarchy}, Level ${group.level}` : ''}
            </option>
          ))}
        </select>
        {positionGroups.length === 0 && (
          <p className="mt-1 text-xs text-gray-500">HR has not configured any pay groups as positions.</p>
        )}
        {movementLabel && (
          <p className="mt-1 text-xs font-medium text-coin-700 dark:text-coin-300">Detected change: {movementLabel}</p>
        )}
        {error('position_paygroup') && <p className="text-red-600 text-sm mt-1">{error('position_paygroup')}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Guard Type *</label>
        <select
          value={data.guard_type || 'permanent'}
          onChange={handleChange('guard_type')}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('guard_type') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
          required
        >
          <option value="permanent">Permanent</option>
          <option value="standby">Standby</option>
          <option value="reliever">Reliever</option>
        </select>
        {error('guard_type') && <p className="text-red-600 text-sm mt-1">{error('guard_type')}</p>}
      </div>

      {canManagePayrollGroup && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Payroll group</label>
          <select
            value={data.payroll_group || ''}
            onChange={handleChange('payroll_group')}
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('payroll_group') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
          >
            <option value="">Select a payroll group</option>
            {Object.entries(payrollGroups).map(([key, group]) => (
              <option key={key} value={key}>
                {group.label} — {Number(group.base_salary).toLocaleString('en-MW')} MWK / month
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-gray-500">
            The group salary is the default for this guard unless an individual salary is set in Finance Payroll.
          </p>
          {error('payroll_group') && <p className="text-red-600 text-sm mt-1">{error('payroll_group')}</p>}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Status *</label>
        <select
          value={data.status || 'active'}
          onChange={handleChange('status')}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('status') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
          required
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
        {error('status') && <p className="text-red-600 text-sm mt-1">{error('status')}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Default Off Day</label>
        <select
          value={data.default_off_day ?? ''}
          onChange={(event) => set('default_off_day', event.target.value === '' ? null : Number(event.target.value))}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        >
          <option value="">None (no regular off day)</option>
          <option value="0">Sunday</option>
          <option value="1">Monday</option>
          <option value="2">Tuesday</option>
          <option value="3">Wednesday</option>
          <option value="4">Thursday</option>
          <option value="5">Friday</option>
          <option value="6">Saturday</option>
        </select>
        {error('default_off_day') && <p className="text-red-600 text-sm mt-1">{error('default_off_day')}</p>}
        <p className="text-xs text-gray-500 mt-1">
          Regular off day for roster scheduling. If the guard is already on a post in the Roster Planner, changing it here updates their roster.
        </p>
      </div>

      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
        <textarea
          value={data.notes || ''}
          onChange={handleChange('notes')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          rows={4}
        />
        {errors.notes && <p className="text-red-600 text-sm mt-1">{errors.notes}</p>}
      </div>
    </>
  );
}
