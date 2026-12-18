import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';
import ContractReviewModal from '@/Pages/Client/Partials/ContractReviewModal';
import {
  ClientContractSummary,
  ContractModalMode,
  contractNeedsReview,
  formatContractDate,
} from '@/Pages/Client/Partials/contractStatus';
import { ContractStatusPill } from '@/Pages/Client/Partials/ContractStatusPill';
import { safeRoute } from '@/utils/route';

interface ClientContractsProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  contracts: ClientContractSummary[];
}

/** Which contract the modal is showing, and in what mode. */
interface OpenContract {
  contract: ClientContractSummary;
  mode: ContractModalMode;
}

/** Ink colour for the days-remaining figure, keyed on the server's expiry_color. */
const EXPIRY_TEXT_COLORS: Record<string, string> = {
  green: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  red: 'text-red-600 dark:text-red-400',
};

/**
 * "My Contract" — the always-available home for the client's agreements.
 *
 * Every contract is reachable in every state: a pending one can be reviewed
 * and signed here, a signed or hard-copy one can be viewed and downloaded.
 * Nothing here is gated on the contract being signed, so the client can
 * retrieve their copy at any time.
 */
export default function ClientContracts({ auth, contracts }: ClientContractsProps) {
  const [openContract, setOpenContract] = useState<OpenContract | null>(null);

  return (
    <ClientLayout title="My Contract" user={auth?.user}>
      <Head title="My Contract" />

      <div className="min-h-full bg-gradient-to-br from-slate-50 via-white to-rose-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/10 sm:min-h-screen">
        <ClientPageHeader
          title="My Contract"
          subtitle="View, download and sign your security services agreement"
          icon="FileCheck"
        />

        <div className="client-page-content mx-auto max-w-7xl space-y-3.5 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
          {contracts.length === 0 ? (
            <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-gray-100 dark:bg-gray-900 rounded-full">
                  <IconMapper name="FileText" size={32} className="text-gray-400 dark:text-gray-500" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No contract yet</h3>
                  <p className="text-gray-500 dark:text-gray-400 mt-1">
                    Your security services agreement will appear here once it has been issued.
                  </p>
                </div>
              </div>
            </Card>
          ) : (
            contracts.map((contract) => {
              const needsReview = contractNeedsReview(contract);
              const signedOn = formatContractDate(contract.signed_at);
              const expiresOn = formatContractDate(contract.expires_at);
              const downloadUrl = safeRoute('client.contracts.download', contract.id);
              const isSigned = contract.status === 'signed';

              return (
                <Card key={contract.id} className="p-4 sm:p-6 dark:bg-gray-800 dark:border-gray-700">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="p-2.5 bg-red-50 dark:bg-red-950/20 rounded-lg shrink-0">
                        <IconMapper name="FileCheck" size={20} className="text-red-600 dark:text-red-400" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {contract.title || 'Security Services Agreement'}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <ContractStatusPill status={contract.status} />
                          {isSigned && contract.days_remaining !== null && (
                            <span
                              className={`text-xs font-semibold ${
                                EXPIRY_TEXT_COLORS[contract.expiry_color] ?? 'text-gray-500 dark:text-gray-400'
                              }`}
                            >
                              {contract.days_remaining} days remaining
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex w-full flex-wrap items-stretch gap-2 sm:w-auto sm:items-center sm:shrink-0">
                      {needsReview && (
                        <Button
                          type="button"
                          className="min-h-11 flex-1 sm:flex-none"
                          onClick={() => setOpenContract({ contract, mode: 'review' })}
                        >
                          <IconMapper name="Pen" size={16} className="mr-2" />
                          Review & Sign
                        </Button>
                      )}
                      {/* Read the agreement in the in-app reader rather than
                          handing the browser a PDF to render. */}
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-11 flex-1 sm:flex-none"
                        onClick={() => setOpenContract({ contract, mode: 'view' })}
                      >
                        <IconMapper name="Eye" size={16} className="mr-2" />
                        View
                      </Button>
                      <Button variant="outline" className="min-h-11 flex-1 sm:flex-none" asChild>
                        <a href={downloadUrl}>
                          <IconMapper name="Download" size={16} className="mr-2" />
                          {isSigned ? 'Download signed copy' : 'Download'}
                        </a>
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <ContractFact label="Sent" value={formatContractDate(contract.sent_at)} />
                    <ContractFact
                      label="Signed"
                      value={
                        signedOn
                          ? contract.signed_by_name
                            ? `${signedOn} — ${contract.signed_by_name}`
                            : signedOn
                          : null
                      }
                    />
                    <ContractFact label="Expires" value={expiresOn} />
                    <ContractFact
                      label="Term"
                      value={`${contract.term_years || 1}-year${contract.auto_renew ? ', auto-renewing' : ''}`}
                    />
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {openContract && (
        <ContractReviewModal
          contract={openContract.contract}
          clientName={auth?.user?.name ?? 'Client'}
          mode={openContract.mode}
          onClose={() => setOpenContract(null)}
        />
      )}
    </ClientLayout>
  );
}

function ContractFact({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-xl border border-gray-200/70 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950">
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{value || '—'}</p>
    </div>
  );
}
