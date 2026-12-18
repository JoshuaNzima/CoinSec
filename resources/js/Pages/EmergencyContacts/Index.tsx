import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import {
  Phone,
  MapPin,
  AlertCircle,
  Building2,
  Ambulance,
  Shield,
  Zap,
  ChevronDown,
  Plus,
  Pencil,
  Trash2,
  Save,
} from 'lucide-react';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import { showConfirm } from '@/Components/ui/dialog-service';

interface Contact {
  id: number;
  name: string;
  type: string;
  phone: string | null;
  alternative_phone: string | null;
  email: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: string | null;
  type_label: string;
}

interface Props {
  contacts: Record<string, Contact[]>;
  typeOptions: Record<string, string>;
  auth: {
    user: {
      canManage?: boolean;
    };
  };
  show_add?: number;
}

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  police: Shield,
  hospital: Building2,
  fire_station: AlertCircle,
  ambulance: Ambulance,
  security: Shield,
  emergency: AlertCircle,
  utility: Zap,
  other: Phone,
};

const typeColors: Record<string, string> = {
  police: 'bg-blue-600 dark:bg-blue-500',
  hospital: 'bg-emerald-600 dark:bg-emerald-500',
  fire_station: 'bg-red-600 dark:bg-red-500',
  ambulance: 'bg-amber-600 dark:bg-amber-500',
  security: 'bg-indigo-600 dark:bg-indigo-500',
  emergency: 'bg-rose-600 dark:bg-rose-500',
  utility: 'bg-yellow-600 dark:bg-yellow-500',
  other: 'bg-gray-600 dark:bg-gray-500',
};

export default function EmergencyContactsIndex({ contacts, typeOptions, auth, show_add }: Props) {
  const [expandedTypes, setExpandedTypes] = useState<string[]>(Object.keys(contacts));
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const { data, setData, post, processing, errors, reset } = useForm({
    name: '',
    type: '',
    phone: '',
    alternative_phone: '',
    email: '',
    address: '',
    latitude: '',
    longitude: '',
    notes: '',
    display_order: '0',
  });

  const editForm = useForm({
    name: '',
    type: '',
    phone: '',
    alternative_phone: '',
    email: '',
    address: '',
    latitude: '',
    longitude: '',
    notes: '',
    display_order: '0',
    is_active: true,
  });

  // Open add modal if show_add query param is present
  useEffect(() => {
    if (show_add) {
      setShowAddModal(true);
    }
  }, [show_add]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('emergency-contacts.store'), {
      onSuccess: () => {
        setShowAddModal(false);
        reset();
      },
    });
  };

  const openEditModal = (contact: Contact) => {
    setEditingContact(contact);
    editForm.setData({
      name: contact.name,
      type: contact.type,
      phone: contact.phone || '',
      alternative_phone: contact.alternative_phone || '',
      email: contact.email || '',
      address: contact.address || '',
      latitude: contact.latitude?.toString() || '',
      longitude: contact.longitude?.toString() || '',
      notes: contact.notes || '',
      display_order: '0',
      is_active: true,
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContact) return;

    router.put(safeRoute('emergency-contacts.update', editingContact.id), editForm.data, {
      onSuccess: () => {
        setShowEditModal(false);
        setEditingContact(null);
      },
    });
  };

  const toggleType = (type: string) => {
    setExpandedTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
  };

  const formatPhoneLink = (phone: string | null): string | null => {
    if (!phone) return null;
    return 'tel:' + phone.replace(/[^\d+]/g, '');
  };

  return (
    <AuthenticatedLayout>
      <Head title="Emergency Contacts" />
      <PageContainer>
        <PageHeader
          title="Emergency Contacts"
          description="Police, hospitals, fire stations and other emergency services."
          actions={
            auth.user?.canManage ? (
              <Button onClick={() => setShowAddModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Contact
              </Button>
            ) : undefined
          }
        />
        {/* Emergency Banner */}
        <div className="rounded-lg border border-coin-200 bg-coin-50 p-4 dark:border-gray-800 dark:bg-gray-900/60">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-coin-600 dark:text-coin-400" />
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-gray-100">Emergency Numbers</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Click on any phone number to call directly from your mobile device.
              </p>
            </div>
          </div>
        </div>

        {/* Contact Groups */}
        <div className="space-y-4">
          {Object.entries(contacts).map(([type, typeContacts]) => {
            const Icon = typeIcons[type] || Phone;
            const isExpanded = expandedTypes.includes(type);
            const colorClass = typeColors[type] || 'bg-gray-600 dark:bg-gray-500';

            return (
              <Card key={type} className="overflow-hidden">
                {/* Section Header */}
                <button
                  onClick={() => toggleType(type)}
                  className="flex w-full items-center justify-between p-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 ${colorClass} rounded-lg`}>
                      <Icon className="h-5 w-5 text-white" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{typeOptions[type]}</h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {typeContacts.length} contact{typeContacts.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                  />
                </button>

                {/* Contact List */}
                {isExpanded && (
                  <div className="border-t border-gray-200 dark:border-gray-800">
                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                      {typeContacts.map((contact) => (
                        <div
                          key={contact.id}
                          className="p-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 sm:p-5"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                            <div className="flex-1 min-w-0">
                              <h4 className="text-lg font-medium text-gray-900 dark:text-gray-100">{contact.name}</h4>

                              {contact.address && (
                                <p className="mt-1 flex items-start gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                                  <MapPin className="h-4 w-4 flex-shrink-0 mt-0.5" />
                                  <span className="line-clamp-2">{contact.address}</span>
                                </p>
                              )}

                              {contact.notes && (
                                <p className="mt-2 text-sm italic text-gray-500 dark:text-gray-400">{contact.notes}</p>
                              )}
                            </div>

                            <div className="flex flex-col gap-2 sm:items-end">
                              {/* Primary Phone */}
                              {contact.phone && (
                                <a
                                  href={formatPhoneLink(contact.phone) || '#'}
                                  className="flex items-center gap-2 rounded-lg bg-coin-100 px-4 py-2 text-coin-800 transition-colors hover:bg-coin-200 dark:bg-coin-900/40 dark:text-coin-200 dark:hover:bg-coin-900/60"
                                >
                                  <Phone className="h-4 w-4" />
                                  <span className="font-medium">{contact.phone}</span>
                                </a>
                              )}

                              {/* Alternative Phone */}
                              {contact.alternative_phone && (
                                <a
                                  href={formatPhoneLink(contact.alternative_phone) || '#'}
                                  className="flex items-center gap-2 rounded-lg bg-gray-100 px-3 py-1.5 text-sm text-gray-600 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                  <span>{contact.alternative_phone}</span>
                                </a>
                              )}

                              {/* Edit/Delete for managers */}
                              {auth.user?.canManage && (
                                <div className="flex items-center gap-2 mt-2">
                                  <button
                                    onClick={() => openEditModal(contact)}
                                    className="rounded p-1.5 text-gray-500 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/30 dark:hover:text-blue-400"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (await showConfirm('Delete this contact?')) {
                                        router.delete(safeRoute('emergency-contacts.destroy', contact.id));
                                      }
                                    }}
                                    className="rounded p-1.5 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {/* Empty State */}
        {Object.keys(contacts).length === 0 && (
          <div className="text-center py-12">
            <div className="mb-4 inline-flex rounded-full bg-gray-100 p-4 dark:bg-gray-800">
              <Phone className="h-8 w-8 text-gray-500 dark:text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">No emergency contacts</h3>
            <p className="mt-1 text-gray-600 dark:text-gray-400">Emergency contacts will appear here once added.</p>
            {auth.user?.canManage && (
              <Button onClick={() => setShowAddModal(true)} className="mt-4">
                <Plus className="h-4 w-4 mr-2" />
                Add First Contact
              </Button>
            )}
          </div>
        )}

        {/* Add Contact Modal */}
        <Modal show={showAddModal} onClose={() => setShowAddModal(false)} maxWidth="2xl">
          <div className="p-4 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Add Emergency Contact</h2>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Contact Name *</Label>
                  <Input
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder="e.g., Kamuzu Central Hospital"
                    className="mt-1"
                  />
                  {errors.name && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.name}</p>}
                </div>

                <div>
                  <Label>Type *</Label>
                  <select
                    value={data.type}
                    onChange={(e) => setData('type', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                  >
                    <option value="">Select type</option>
                    {Object.entries(typeOptions).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  {errors.type && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.type}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="flex items-center gap-2">
                    <Phone className="h-4 w-4" /> Primary Phone
                  </Label>
                  <Input
                    value={data.phone}
                    onChange={(e) => setData('phone', e.target.value)}
                    placeholder="e.g., +265 1 234 567"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Alternative Phone</Label>
                  <Input
                    value={data.alternative_phone}
                    onChange={(e) => setData('alternative_phone', e.target.value)}
                    placeholder="e.g., +265 9 876 543"
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label>Email Address</Label>
                <Input
                  type="email"
                  value={data.email}
                  onChange={(e) => setData('email', e.target.value)}
                  placeholder="contact@example.com"
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" /> Physical Address
                </Label>
                <Textarea
                  value={data.address}
                  onChange={(e) => setData('address', e.target.value)}
                  placeholder="Enter the full address..."
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Latitude</Label>
                  <Input
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    value={data.latitude}
                    onChange={(e) => setData('latitude', e.target.value)}
                    placeholder="-13.9626"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Longitude</Label>
                  <Input
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    value={data.longitude}
                    onChange={(e) => setData('longitude', e.target.value)}
                    placeholder="33.7741"
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" /> Notes
                </Label>
                <Textarea
                  value={data.notes}
                  onChange={(e) => setData('notes', e.target.value)}
                  placeholder="Additional information..."
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowAddModal(false)}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={processing} className="w-full sm:w-auto">
                  <Save className="h-4 w-4 mr-2" />
                  {processing ? 'Saving...' : 'Save Contact'}
                </Button>
              </div>
            </form>
          </div>
        </Modal>

        {/* Edit Contact Modal */}
        <Modal show={showEditModal} onClose={() => setShowEditModal(false)} maxWidth="2xl">
          <div className="p-4 sm:p-6">
            <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-gray-100">Edit Emergency Contact</h2>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Contact Name *</Label>
                  <Input
                    value={editForm.data.name}
                    onChange={(e) => editForm.setData('name', e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Type *</Label>
                  <select
                    value={editForm.data.type}
                    onChange={(e) => editForm.setData('type', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-coin-500 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100"
                  >
                    {Object.entries(typeOptions).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="flex items-center gap-2">
                    <Phone className="h-4 w-4" /> Primary Phone
                  </Label>
                  <Input
                    value={editForm.data.phone}
                    onChange={(e) => editForm.setData('phone', e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Alternative Phone</Label>
                  <Input
                    value={editForm.data.alternative_phone}
                    onChange={(e) => editForm.setData('alternative_phone', e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label>Email Address</Label>
                <Input
                  type="email"
                  value={editForm.data.email}
                  onChange={(e) => editForm.setData('email', e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <MapPin className="h-4 w-4" /> Physical Address
                </Label>
                <Textarea
                  value={editForm.data.address}
                  onChange={(e) => editForm.setData('address', e.target.value)}
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Latitude</Label>
                  <Input
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    value={editForm.data.latitude}
                    onChange={(e) => editForm.setData('latitude', e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Longitude</Label>
                  <Input
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    value={editForm.data.longitude}
                    onChange={(e) => editForm.setData('longitude', e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" /> Notes
                </Label>
                <Textarea
                  value={editForm.data.notes}
                  onChange={(e) => editForm.setData('notes', e.target.value)}
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowEditModal(false)}
                  className="w-full sm:w-auto"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={editForm.processing} className="w-full sm:w-auto">
                  <Save className="h-4 w-4 mr-2" />
                  {editForm.processing ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
