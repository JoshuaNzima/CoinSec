import React from 'react';
import { Head, Link } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import { safeRoute } from '@/utils/route';

interface Contact {
  name: string;
  role: string;
  phone: string | null;
  email: string | null;
  type: 'hotline' | 'personnel' | 'placeholder';
  icon: string;
}

interface ClientContactsProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  client: { id: number; name: string } | null;
  contacts: Contact[];
  selectedContact: Contact | null;
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function ClientContacts({ auth, client, contacts, selectedContact }: ClientContactsProps) {
  const isDetail = selectedContact !== null;

  return (
    <ClientLayout title={isDetail ? 'Contact details' : 'Contacts'} user={auth?.user}>
      <Head title={isDetail ? 'Contact details' : 'Important contacts'} />
      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader
          title={isDetail ? 'Contact details' : 'Important contacts'}
          subtitle={isDetail ? 'Contact your Coin Security team' : 'People and numbers supporting your account'}
          icon={isDetail ? 'UserRound' : 'Phone'}
          backLink={
            isDetail ? (
              <Link
                href={safeRoute('client.contacts')}
                className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-red-900 dark:text-gray-400 dark:hover:text-red-200"
              >
                <IconMapper name="ArrowLeft" size={16} />
                All contacts
              </Link>
            ) : undefined
          }
          containerClassName="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8"
        />

        <div className="client-page-content mx-auto max-w-4xl space-y-3.5 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6 lg:px-8">
          {!client ? (
            <Card className="p-6 text-center dark:border-gray-700 dark:bg-gray-800">
              <p className="font-semibold text-red-950 dark:text-white">No client account is linked</p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Contact support if you think this is a mistake.
              </p>
            </Card>
          ) : isDetail && selectedContact ? (
            <Card className="space-y-5 rounded-2xl border-gray-200/80 p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-8">
              <div className="flex items-center gap-4">
                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-lg font-bold text-red-900 ring-1 ring-inset ring-rose-100 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900/50">
                  {getInitials(selectedContact.name)}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">{selectedContact.role}</p>
                  {selectedContact.name !== selectedContact.phone && (
                    <h2 className="break-words text-xl font-bold text-red-950 dark:text-white">
                      {selectedContact.name}
                    </h2>
                  )}
                </div>
              </div>

              {selectedContact.phone && (
                <a
                  href={`tel:${selectedContact.phone.replace(/[^\d+]/g, '')}`}
                  className="flex min-h-14 items-center gap-3 rounded-xl border border-red-100 bg-red-50 px-4 font-semibold text-red-900 transition-colors hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200 dark:hover:bg-red-950/60"
                >
                  <IconMapper name="Phone" size={19} />
                  <span className="min-w-0 break-all">{selectedContact.phone}</span>
                  <span className="ml-auto text-sm">Call</span>
                </a>
              )}
              {selectedContact.email && (
                <a
                  href={`mailto:${selectedContact.email}`}
                  className="flex min-h-14 items-center gap-3 rounded-xl border border-gray-200/80 bg-gray-50 px-4 font-medium text-gray-800 transition-colors hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
                >
                  <IconMapper name="Mail" size={19} />
                  <span className="min-w-0 break-all">{selectedContact.email}</span>
                  <span className="ml-auto text-sm">Email</span>
                </a>
              )}
              {!selectedContact.phone && !selectedContact.email && (
                <p className="rounded-xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-gray-900 dark:text-gray-300">
                  Contact details are not currently available.
                </p>
              )}
            </Card>
          ) : contacts.length > 0 ? (
            <div className="space-y-3">
              {contacts.map((contact, index) => (
                <Link
                  key={`${contact.role}-${index}`}
                  href={safeRoute('client.contacts.show', index)}
                  className="flex min-h-[84px] items-center gap-3.5 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-200 hover:shadow-md dark:border-gray-800 dark:bg-gray-900 dark:hover:border-red-900"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-red-900 ring-1 ring-inset ring-rose-100 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900/50">
                    <IconMapper name={contact.icon} size={21} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="text-[15px] font-bold text-red-950 dark:text-white">{contact.role}</span>
                    <span className="truncate text-sm text-gray-600 dark:text-gray-300">{contact.name}</span>
                    {contact.phone && contact.name !== contact.phone && (
                      <span className="text-sm text-gray-600 dark:text-gray-300">{contact.phone}</span>
                    )}
                  </span>
                  <IconMapper name="ChevronRight" size={18} className="shrink-0 text-gray-500" />
                </Link>
              ))}
            </div>
          ) : (
            <Card className="p-6 text-center dark:border-gray-700 dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">No contact details are available.</p>
            </Card>
          )}
        </div>
      </div>
    </ClientLayout>
  );
}
