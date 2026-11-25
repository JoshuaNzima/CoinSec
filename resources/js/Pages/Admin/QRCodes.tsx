import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';


interface SiteItem {
  id: number;
  name: string;
  qr_code: string | null;
  status: string;
}

interface ZoneItem {
  id: number;
  name: string;
  code?: string;
  description?: string;
  checkpoints_count?: number;
  sites?: SiteItem[];
}

interface PageProps {
  zones?: ZoneItem[];
}

export default function QRCodes() {
  const { zones = [] } = usePage().props as PageProps;

  // Flatten all sites from all zones
  const allSites = zones.flatMap((z) => z.sites || []);
  const sitesWithQr = allSites.filter((s) => s.qr_code);
  const sitesWithoutQr = allSites.filter((s) => !s.qr_code);

  const printQr = (siteId: number) => {
    const url = safeRoute('admin.clients.sites.qr-print', siteId);
    window.open(url, '_blank', 'width=600,height=800');
  };

  const printLandscapeQr = (siteId: number) => {
    const url = safeRoute('admin.clients.sites.qr-print', siteId) + '?layout=landscape';
    window.open(url, '_blank', 'width=900,height=700');
  };

  return (
    <AuthenticatedLayout header="QR Codes">
      <Head title="QR Codes" />
      <PageContainer>
        <PageHeader
          title="QR Code Management"
          description="Generate, print, and download site QR codes."
          actions={
            <Button asChild variant="outline">
              <a href={safeRoute('admin.qr-codes.download-bulk')}>
                <IconMapper name="Download" size={16} className="mr-2" />
                Download all
              </a>
            </Button>
          }
        />

        <StatGrid columns={4}>
          <StatCard icon={<IconMapper name="MapPin" size={20} />} title="Total Sites" value={allSites.length} subtitle="Across all zones" color="slate" />
          <StatCard icon={<IconMapper name="QrCode" size={20} />} title="With QR Code" value={sitesWithQr.length} subtitle="Ready to print" color="green" />
          <StatCard icon={<IconMapper name="CircleAlert" size={20} />} title="Need QR Code" value={sitesWithoutQr.length} subtitle="Awaiting generation" color="amber" />
          <StatCard icon={<IconMapper name="Map" size={20} />} title="Zones" value={zones.length} subtitle="Configured zones" color="blue" />
        </StatGrid>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {/* Sites with QR Codes */}
          <Card className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Sites with QR Codes</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Sites that have QR codes generated. You can download individual QR codes or use bulk download.
            </p>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {sitesWithQr.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400">No sites with QR codes found.</p>
              )}
              {sitesWithQr.map((site) => (
                <div
                  key={site.id}
                  className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-950/20"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 dark:text-gray-100 truncate">{site.name}</div>
                      <div className="text-xs font-mono text-coin-600 dark:text-coin-400">{site.qr_code}</div>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs ${
                          site.status === 'active'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {site.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={safeRoute('admin.clients.sites.qr', site.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm px-3 py-1.5 rounded-md border dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 whitespace-nowrap"
                      >
                        View QR
                      </a>
                      <button
                        onClick={() => printQr(site.id)}
                        className="text-sm px-3 py-1.5 rounded-md border dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 whitespace-nowrap"
                      >
                        Print
                      </button>
                      <button
                        onClick={() => printLandscapeQr(site.id)}
                        title="Print in landscape format with prominent emergency hotline"
                        className="text-sm px-3 py-1.5 rounded-md border dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 whitespace-nowrap"
                      >
                        Print Landscape
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Sites Needing QR Codes */}
          <Card className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Sites Needing QR Codes</h2>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Sites without QR codes. Generate QR codes for these sites individually or use bulk generation.
            </p>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {sitesWithoutQr.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400">All sites have QR codes generated.</p>
              )}
              {sitesWithoutQr.map((site) => (
                <div
                  key={site.id}
                  className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-950/20"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 dark:text-gray-100 truncate">{site.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">No QR code generated</div>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs ${
                          site.status === 'active'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
                            : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                        }`}
                      >
                        {site.status}
                      </span>
                    </div>
                    <Link
                      href={safeRoute('admin.clients.sites.qr', site.id)}
                      className="text-sm px-3 py-1.5 rounded-md bg-coin-600 text-white hover:bg-coin-700 whitespace-nowrap"
                    >
                      Generate
                    </Link>
                  </div>
                </div>
              ))}
            </div>
            {sitesWithoutQr.length > 0 && (
              <div className="mt-4 pt-4 border-t dark:border-gray-700">
                <a
                  href={safeRoute('admin.qr-codes.download-bulk')}
                  className="inline-flex items-center gap-2 text-sm text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                >
                  <IconMapper name="RefreshCw" size={14} />
                  Bulk generate all missing QR codes
                </a>
              </div>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Bulk Downloads</h2>
            <div className="space-y-3">
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-950/20">
                <div className="font-medium text-gray-900 dark:text-gray-100">Download All QR Codes</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Download ZIP with all site, zone, and checkpoint QR codes
                </div>
                <a
                  href={safeRoute('admin.qr-codes.download-bulk')}
                  className="mt-2 inline-block text-sm text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                >
                  Download ZIP
                </a>
              </div>
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-950/20">
                <div className="font-medium text-gray-900 dark:text-gray-100">Download Saved</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Download previously generated QR codes</div>
                <a
                  href={safeRoute('admin.qr-codes.download-saved')}
                  className="mt-2 inline-block text-sm text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
                >
                  Download Saved
                </a>
              </div>
            </div>
          </Card>

          <Card className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-gray-100">Zones Overview</h2>
            <div className="space-y-3">
              {zones.length === 0 && <p className="text-sm text-gray-500 dark:text-gray-400">No zones found.</p>}
              {zones.map((z) => (
                <div
                  key={z.id}
                  className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-950/20"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900 dark:text-gray-100">{z.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {z.code ?? 'No code'} • {z.sites?.length ?? 0} sites • {z.checkpoints_count ?? 0} checkpoints
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
