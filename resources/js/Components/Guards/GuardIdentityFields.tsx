import IconMapper from '@/Components/IconMapper';
import type { GuardFormFieldProps } from './GuardFormFields';

interface GuardIdentityFieldsProps extends GuardFormFieldProps {
  supervisors: { id: number; name: string }[];
  canAssignSupervisor: boolean;
}

export default function GuardIdentityFields({
  data,
  errors,
  handleChange,
  set,
  error,
  openDatePicker,
  onPhoneChange,
  onIdChange,
  supervisors,
  canAssignSupervisor,
}: GuardIdentityFieldsProps) {
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Employee ID</label>
        <input
          type="text"
          value={data.employee_id}
          placeholder="Auto-generated"
          disabled
          className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 focus:ring-2 focus:ring-red-500"
        />
        {errors.employee_id && <p className="text-red-600 text-sm mt-1">{errors.employee_id}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
        <input
          type="text"
          value={data.name}
          onChange={handleChange('name')}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('name') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
          required
        />
        {error('name') && <p className="text-red-600 text-sm mt-1">{error('name')}</p>}
      </div>

      {canAssignSupervisor && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Supervisor</label>
          <select
            value={data.supervisor_id || ''}
            onChange={handleChange('supervisor_id')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          >
            <option value="">Select a Supervisor</option>
            {supervisors.map((supervisor) => (
              <option key={supervisor.id} value={supervisor.id}>
                {supervisor.name}
              </option>
            ))}
          </select>
          {errors.supervisor_id && <p className="text-red-600 text-sm mt-1">{errors.supervisor_id}</p>}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Phone *</label>
        <input
          type="tel"
          value={data.phone}
          onChange={(event) => onPhoneChange?.('phone', event)}
          placeholder="+265XXXXXXXXX or 0XXXXXXXXX"
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('phone') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
          required
        />
        {error('phone') && <p className="text-red-600 text-sm mt-1">{error('phone')}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
        <input
          type="email"
          value={data.email || ''}
          onChange={handleChange('email')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        />
        {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">ID Number</label>
        <input
          type="text"
          value={data.id_number || ''}
          onChange={onIdChange}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('id_number') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
        />
        {error('id_number') && <p className="text-red-600 text-sm mt-1">{error('id_number')}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Date of Birth *</label>
        <div className="relative">
          <input
            type="text"
            value={data.date_of_birth || ''}
            onChange={handleChange('date_of_birth')}
            placeholder="dd/mm/yyyy"
            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('date_of_birth') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
            required
          />
          <button
            type="button"
            onClick={() => openDatePicker?.('date_of_birth')}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-red-600 transition-colors"
            title="Pick date"
          >
            <IconMapper name="Calendar" size={18} />
          </button>
        </div>
        {error('date_of_birth') && <p className="text-red-600 text-sm mt-1">{error('date_of_birth')}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Gender *</label>
        <select
          value={data.gender || ''}
          onChange={handleChange('gender')}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('gender') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
          required
        >
          <option value="">Select Gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
        {error('gender') && <p className="text-red-600 text-sm mt-1">{error('gender')}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
        <textarea
          value={data.address || ''}
          onChange={handleChange('address')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          rows={3}
        />
        {errors.address && <p className="text-red-600 text-sm mt-1">{errors.address}</p>}
      </div>
    </>
  );
}
