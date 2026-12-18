import React from 'react';
import { Head, Link } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import { safeRoute } from '@/utils/route';

interface ClientService {
  id: number;
  name: string;
  description: string | null;
  quantity: number | null;
}

interface ClientServicesProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  client: { id: number; name: string } | null;
  services: ClientService[];
}

export default function ClientServices({ auth, client, services }: ClientServicesProps) {
  return (
    <ClientLayout title="Our Services" user={auth?.user}>
      <Head title="Our Services" />
      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader
          title="Our Services"
          subtitle="Services currently assigned to your account"
          icon="ShieldCheck"
        />
        <div className="client-page-content mx-auto max-w-5xl space-y-3.5 px-4 py-4 sm:space-y-5 sm:px-6 sm:py-6 lg:px-8">
          {!client ? (
            <Card className="p-6 text-center dark:border-gray-700 dark:bg-gray-800">
              <p className="font-semibold text-red-950 dark:text-white">No client account is linked</p>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Contact support if you think this is a mistake.
              </p>
            </Card>
          ) : services.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
              {services.map((service) => (
                <Card
                  key={service.id}
                  className="rounded-2xl border-gray-200/80 p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-red-900 ring-1 ring-inset ring-rose-100 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-900/50">
                      <IconMapper name="ShieldCheck" size={21} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-bold text-red-950 dark:text-white">{service.name}</h2>
                      {service.quantity !== null && service.quantity > 1 && (
                        <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                          Quantity: {service.quantity}
                        </p>
                      )}
                    </div>
                  </div>
                  {service.description && (
                    <p className="mt-4 whitespace-pre-line text-sm leading-6 text-gray-600 dark:text-gray-300">
                      {service.description}
                    </p>
                  )}
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-6 text-center dark:border-gray-700 dark:bg-gray-800 sm:p-8">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                <IconMapper name="ShieldCheck" size={22} />
              </span>
              <h2 className="mt-3 font-semibold text-red-950 dark:text-white">No services are listed yet</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                Ask our team if you have questions about the services on your account.
              </p>
              <Link
                href={safeRoute('client.support')}
                className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-800 px-4 text-sm font-semibold text-white hover:bg-red-900"
              >
                <IconMapper name="Headphones" size={17} />
                Contact support
              </Link>
            </Card>
          )}
        </div>
      </div>
    </ClientLayout>
  );
}
