import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { Card } from '@/Components/ui/card';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { ArrowLeft, Save, Phone, MapPin, AlertCircle } from 'lucide-react';
import { Link } from '@inertiajs/react';
import { Textarea } from '@/Components/ui/textarea';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';

interface Props {
  typeOptions: Record<string, string>;
}

export default function CreateEmergencyContact({ typeOptions }: Props) {
  const { data, setData, post, processing, errors } = useForm({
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('emergency-contacts.store'));
  };

  return (
    <AuthenticatedLayout>
      <Head title="Add Emergency Contact" />
      <PageContainer className="mx-auto max-w-3xl">
        <PageHeader
          title="Add Emergency Contact"
          description="Add a new emergency service contact."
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
            {/* Name & Type */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Contact Name *</Label>
                <Input
                  id="name"
                  value={data.name}
                  onChange={(e) => setData('name', e.target.value)}
                  placeholder="e.g., Kamuzu Central Hospital"
                />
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone" className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Primary Phone
                </Label>
                <Input
                  id="phone"
                  value={data.phone}
                  onChange={(e) => setData('phone', e.target.value)}
                  placeholder="e.g., +265 1 234 567"
                />
                {errors.phone && <p className="text-sm text-red-600 dark:text-red-400">{errors.phone}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="alternative_phone">Alternative Phone</Label>
                <Input
                  id="alternative_phone"
                  value={data.alternative_phone}
                  onChange={(e) => setData('alternative_phone', e.target.value)}
                  placeholder="e.g., +265 9 876 543"
                />
                {errors.alternative_phone && (
                  <p className="text-sm text-red-600 dark:text-red-400">{errors.alternative_phone}</p>
                )}
              </div>
            </div>

            {/* Email & Address */}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={data.email}
                onChange={(e) => setData('email', e.target.value)}
                placeholder="contact@example.com"
              />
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
                placeholder="Enter the full address..."
                rows={3}
              />
              {errors.address && <p className="text-sm text-red-600 dark:text-red-400">{errors.address}</p>}
            </div>

            {/* GPS Coordinates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  placeholder="-13.9626"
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
                  placeholder="33.7741"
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
              <Textarea
                id="notes"
                value={data.notes}
                onChange={(e) => setData('notes', e.target.value)}
                placeholder="Additional information..."
                rows={3}
              />
              {errors.notes && <p className="text-sm text-red-600 dark:text-red-400">{errors.notes}</p>}
            </div>

            {/* Submit Buttons */}
            <div className="flex flex-col gap-3 border-t border-gray-200 pt-4 dark:border-gray-800 sm:flex-row">
              <Button type="submit" disabled={processing}>
                <Save className="mr-2 h-4 w-4" />
                {processing ? 'Saving...' : 'Save Contact'}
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
