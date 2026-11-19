import type { ChangeEvent } from 'react';
import type { GuardFormFieldProps } from './GuardFormFields';

interface GuardPersonalFieldsProps extends GuardFormFieldProps {
  onEmergencyNameChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onEmergencyPhoneChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

const DISTRICTS = [
  'Balaka',
  'Blantyre',
  'Chikwawa',
  'Chiradzulu',
  'Chitipa',
  'Dedza',
  'Dowa',
  'Karonga',
  'Kasungu',
  'Likoma',
  'Lilongwe',
  'Machinga',
  'Mangochi',
  'Mchinji',
  'Mulanje',
  'Mwanza',
  'Mzimba',
  'Neno',
  'Nkhata Bay',
  'Nkhotakota',
  'Nsanje',
  'Ntcheu',
  'Ntchisi',
  'Phalombe',
  'Rumphi',
  'Salima',
  'Thyolo',
  'Zomba',
];

const EDUCATION_LEVELS = [
  'None',
  'Primary School',
  'Secondary School (JCE)',
  'Secondary School (MSCE)',
  'Certificate',
  'Diploma',
  "Bachelor's Degree",
  "Master's Degree",
  'PhD',
  'Other',
];

export default function GuardPersonalFields({
  data,
  errors,
  handleChange,
  set,
  error,
  onPhoneChange,
  onEmergencyNameChange,
  onEmergencyPhoneChange,
}: GuardPersonalFieldsProps) {
  return (
    <>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Residence Address</label>
        <input
          type="text"
          value={data.residence_address || ''}
          onChange={handleChange('residence_address')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Residence District</label>
        <select
          value={data.residence_district || ''}
          onChange={handleChange('residence_district')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        >
          <option value="">Select District</option>
          {DISTRICTS.map((district) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Marital Status</label>
        <select
          value={data.marital_status || ''}
          onChange={handleChange('marital_status')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        >
          <option value="">Select</option>
          <option value="single">Single</option>
          <option value="married">Married</option>
          <option value="divorced">Divorced</option>
          <option value="widowed">Widowed</option>
        </select>
      </div>
      {(data.marital_status === 'married' || data.marital_status === 'widowed') && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Spouse Name</label>
            <input
              type="text"
              value={data.spouse_name || ''}
              onChange={handleChange('spouse_name')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Spouse Phone</label>
            <input
              type="tel"
              value={data.spouse_phone || ''}
              onChange={(event) => onPhoneChange?.('spouse_phone', event)}
              placeholder="+265XXXXXXXXX or 0XXXXXXXXX"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
            />
          </div>
        </>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Next of Kin Name</label>
        <input
          type="text"
          value={data.next_of_kin_name || ''}
          onChange={handleChange('next_of_kin_name')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Next of Kin Phone</label>
        <input
          type="tel"
          value={data.next_of_kin_phone || ''}
          onChange={(event) => onPhoneChange?.('next_of_kin_phone', event)}
          placeholder="+265XXXXXXXXX or 0XXXXXXXXX"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Home Village</label>
        <input
          type="text"
          value={data.home_village || ''}
          onChange={handleChange('home_village')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Home T/A</label>
        <input
          type="text"
          value={data.home_ta || ''}
          onChange={handleChange('home_ta')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Home District</label>
        <select
          value={data.home_district || ''}
          onChange={handleChange('home_district')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        >
          <option value="">Select District</option>
          {DISTRICTS.map((district) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Education Level</label>
        <select
          value={data.education_level || ''}
          onChange={handleChange('education_level')}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        >
          <option value="">Select Education Level</option>
          {EDUCATION_LEVELS.map((level) => (
            <option key={level} value={level}>
              {level}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Qualifications (JSON or comma list)</label>
        <textarea
          value={
            Array.isArray(data.qualifications)
              ? JSON.stringify(data.qualifications)
              : (data.qualifications as string) || ''
          }
          onChange={(event) => set('qualifications', event.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          rows={2}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Languages (JSON or comma list)</label>
        <textarea
          value={Array.isArray(data.languages) ? JSON.stringify(data.languages) : (data.languages as string) || ''}
          onChange={(event) => set('languages', event.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
          rows={2}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Dependents</label>
        <input
          type="number"
          value={data.dependents_count || 0}
          onChange={(event) => set('dependents_count', Number(event.target.value))}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
        />
      </div>

      {Number(data.dependents_count || 0) >= 1 && (
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Children Names</label>
          <textarea
            value={data.children_names || ''}
            onChange={handleChange('children_names')}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
            rows={2}
            placeholder="List children names separated by commas"
          />
          {errors.children_names && <p className="text-red-600 text-sm mt-1">{errors.children_names}</p>}
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Emergency Contact Name</label>
        <input
          type="text"
          value={data.emergency_contact_name || ''}
          onChange={onEmergencyNameChange}
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('emergency_contact_name') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
        />
        {error('emergency_contact_name') && (
          <p className="text-red-600 text-sm mt-1">{error('emergency_contact_name')}</p>
        )}
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Emergency Contact Phone</label>
        <input
          type="tel"
          value={data.emergency_contact_phone || ''}
          onChange={onEmergencyPhoneChange}
          placeholder="+265XXXXXXXXX or 0XXXXXXXXX"
          className={`w-full px-4 py-2 border rounded-lg focus:ring-2 ${error('emergency_contact_phone') ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-red-500'}`}
        />
        {error('emergency_contact_phone') && (
          <p className="text-red-600 text-sm mt-1">{error('emergency_contact_phone')}</p>
        )}
      </div>
    </>
  );
}
