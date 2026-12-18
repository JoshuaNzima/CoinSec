import { Head, useForm, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Checkbox } from '@/Components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { ArrowLeft, Save, Phone, MapPin, AlertCircle } from 'lucide-react';
import { Textarea } from '@/Components/ui/textarea';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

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
  is_active: boolean;
  notes: string | null;
  display_order: number;
}

interface Props {
  contact: Contact;
  typeOptions: Record<string, string>;
}

export default function EditEmergencyContact({ contact, typeOptions }: Props) {
  const { data, setData, put, processing, errors } = useForm({
    name: contact.name,
    type: contact.type,
    phone: contact.phone || '',
    alternative_phone: contact.alternative_phone || '',
    email: contact.email || '',
    address: contact.address || '',
    latitude: contact.latitude?.toString() || '',
    longitude: contact.longitude?.toString() || '',
    notes: contact.notes || '',
    display_order: contact.display_order.toString(),
    is_active: contact.is_active,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    put(safeRoute('emergency-contacts.update', contact.id));
  };

  return (
    <AuthenticatedLayout>
      <Head title="Edit Emergency Contact" />
      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader
          title="Edit Emergency Contact"
          description="Update emergency service contact information."
          actions={
            <Button variant="outline" asChild>
              <Link href={safeRoute('emergency-contacts.index')}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Contacts
              </Link>
            </Button>
          }
        />
        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Active Status */}
            <div className="flex items-center gap-3 rounded-lg bg-gray-100 p-4 dark:bg-gray-800/50">
              <Checkbox
                id="is_active"
                checked={data.is_active}
                onCheckedChange={(checked) => setData('is_active', checked as boolean)}
              />
              <Label htmlFor="is_active" className="cursor-pointer">
                Contact is active and visible
              </Label>
            </div>

            {/* Name & Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Contact Name *</Label>
                <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} />
                {errors.name && <p className="text-sm text-red-600 dark:text-red-400">{errors.name}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Type *</Label>
                <Select value={data.type} onValueChange={(value) => setData('type', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(typeOptions).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.type && <p className="text-sm text-red-600 dark:text-red-400">{errors.type}</p>}
              </div>
            </div>

            {/* Phone Numbers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Primary Phone
                </Label>
                <Input id="phone" value={data.phone} onChange={(e) => setData('phone', e.target.value)} />
                {errors.phone && <p className="text-sm text-red-600 dark:text-red-400">{errors.phone}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="alternative_phone">Alternative Phone</Label>
                <Input
                  id="alternative_phone"
                  value={data.alternative_phone}
                  onChange={(e) => setData('alternative_phone', e.target.value)}
                />
                {errors.alternative_phone && (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.alternative_phone}</p>
                )}
              </div>
            </div>

            {/* Email & Address */}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input id="email" type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} />
              {errors.email && <p className="text-sm text-red-600 dark:text-red-400">{errors.email}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="address" className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Physical Address
              </Label>
              <Textarea
                id="address"
                value={data.address}
                onChange={(e) => setData('address', e.target.value)}
                rows={3}
              />
              {errors.address && <p className="text-sm text-red-600 dark:text-red-400">{errors.address}</p>}
            </div>

            {/* GPS Coordinates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="latitude">Latitude</Label>
                <Input
                  id="latitude"
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  value={data.latitude}
                  onChange={(e) => setData('latitude', e.target.value)}
                />
                {errors.latitude && <p className="text-sm text-red-600 dark:text-red-400">{errors.latitude}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="longitude">Longitude</Label>
                <Input
                  id="longitude"
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  value={data.longitude}
                  onChange={(e) => setData('longitude', e.target.value)}
                />
                {errors.longitude && <p className="text-sm text-red-600 dark:text-red-400">{errors.longitude}</p>}
              </div>
            </div>

            {/* Display Order */}
            <div className="space-y-2">
              <Label htmlFor="display_order">Display Order</Label>
              <Input
                id="display_order"
                type="number"
                min="0"
                value={data.display_order}
                onChange={(e) => setData('display_order', e.target.value)}
                className="w-32"
              />
              {errors.display_order && <p className="text-sm text-red-600 dark:text-red-400">{errors.display_order}</p>}
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes" className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                Notes
              </Label>
              <Textarea id="notes" value={data.notes} onChange={(e) => setData('notes', e.target.value)} rows={3} />
              {errors.notes && <p className="text-sm text-red-600 dark:text-red-400">{errors.notes}</p>}
            </div>

            {/* Submit Buttons */}
            <div className="flex flex-col gap-3 border-t border-gray-200 pt-4 dark:border-gray-800 sm:flex-row">
              <Button type="submit" disabled={processing}>
                <Save className="mr-2 h-4 w-4" />
                {processing ? 'Saving...' : 'Update Contact'}
              </Button>
              <Button variant="outline" asChild>
                <Link href={safeRoute('emergency-contacts.index')}>Cancel</Link>
              </Button>
            </div>
          </form>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
