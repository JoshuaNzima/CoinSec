import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import ClientLayout from '@/Layouts/ClientLayout';
import { Card } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import IconMapper from '@/Components/IconMapper';
import { formatDistanceToNow } from '@/Components/format';
import { StatusBadge, SeverityBadge } from '@/Pages/Client/Partials/ClientStatusBadges';
import ClientPageHeader from '@/Pages/Client/Partials/ClientPageHeader';

interface Incident {
  id: number;
  title: string;
  description: string | null;
  type: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  site_name: string | null;
  guard_name: string | null;
  created_at: string;
  resolved_at: string | null;
}

interface ClientReportsProps {
  auth: {
    user: {
      id: number;
      name: string;
      email: string;
    };
  };
  client: {
    id: number;
    name: string;
  } | null;
  incidents: Incident[];
}

function formatDate(dateString: string | null): string {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ClientReports({ auth, client, incidents }: ClientReportsProps) {
  const [filter, setFilter] = useState<{ status: string; severity: string }>({ status: 'all', severity: 'all' });
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const handleViewIncident = (incident: Incident) => {
    setSelectedIncident(incident);
    setIsDetailModalOpen(true);
  };

  const filteredIncidents = incidents.filter((incident) => {
    if (filter.status !== 'all' && incident.status !== filter.status) return false;
    if (filter.severity !== 'all' && incident.severity !== filter.severity) return false;
    return true;
  });

  const stats = {
    total: incidents.length,
    open: incidents.filter((i) => i.status === 'open').length,
    resolved: incidents.filter((i) => i.status === 'resolved' || i.status === 'closed').length,
    critical: incidents.filter((i) => i.severity === 'critical').length,
  };

  if (!client) {
    return (
      <ClientLayout title="Reports" user={auth?.user}>
        <Head title="Reports" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
            <div className="flex flex-col items-center gap-4">
              <div className="p-4 bg-amber-100 dark:bg-amber-900/20 rounded-full">
                <IconMapper name="AlertCircle" size={32} className="text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">No Client Assigned</h3>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  Your account is not linked to any client. Please contact support for assistance.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </ClientLayout>
    );
  }

  return (
    <ClientLayout title="Reports" user={auth?.user}>
      <Head title="Reports" />

      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <ClientPageHeader
          title="Security Reports"
          subtitle="View incidents and reports for your sites"
          icon="FileText"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Total Reports</p>
              <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</p>
            </Card>
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Open</p>
              <p className="text-xl sm:text-2xl font-bold text-red-600 dark:text-red-400">{stats.open}</p>
            </Card>
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Resolved</p>
              <p className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.resolved}</p>
            </Card>
            <Card className="p-3 sm:p-4 dark:bg-gray-800 dark:border-gray-700">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">Critical</p>
              <p className="text-xl sm:text-2xl font-bold text-orange-600 dark:text-orange-400">{stats.critical}</p>
            </Card>
          </div>

          {/* Filters */}
          <Card className="p-4 dark:bg-gray-800 dark:border-gray-700">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Status:</span>
                <div className="flex gap-1">
                  {['all', 'open', 'in-progress', 'resolved', 'closed'].map((status) => (
                    <Button
                      key={status}
                      size="sm"
                      variant={filter.status === status ? 'default' : 'outline'}
                      onClick={() => setFilter({ ...filter, status })}
                      className={filter.status === status ? 'bg-red-600' : 'dark:border-gray-600 dark:text-gray-300'}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Severity:</span>
                <div className="flex gap-1">
                  {['all', 'critical', 'high', 'medium', 'low'].map((severity) => (
                    <Button
                      key={severity}
                      size="sm"
                      variant={filter.severity === severity ? 'default' : 'outline'}
                      onClick={() => setFilter({ ...filter, severity })}
                      className={
                        filter.severity === severity ? 'bg-red-600' : 'dark:border-gray-600 dark:text-gray-300'
                      }
                    >
                      {severity.charAt(0).toUpperCase() + severity.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Incidents List */}
          {filteredIncidents.length === 0 ? (
            <Card className="p-8 text-center dark:bg-gray-800 dark:border-gray-700">
              <IconMapper name="FileText" size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <p className="text-gray-500 dark:text-gray-400">No reports found</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredIncidents.map((incident) => (
                <Card
                  key={incident.id}
                  className="p-4 sm:p-5 dark:bg-gray-800 dark:border-gray-700 hover:shadow-lg transition-all cursor-pointer"
                  onClick={() => handleViewIncident(incident)}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm sm:text-base">
                          {incident.title}
                        </h3>
                        <SeverityBadge severity={incident.severity} />
                        <StatusBadge status={incident.status} />
                      </div>

                      {incident.description && (
                        <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                          {incident.description}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                        {incident.site_name && (
                          <span className="flex items-center gap-1">
                            <IconMapper name="Building" size={14} />
                            <span className="truncate">{incident.site_name}</span>
                          </span>
                        )}
                        {incident.guard_name && (
                          <span className="flex items-center gap-1">
                            <IconMapper name="Shield" size={14} />
                            {incident.guard_name}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <IconMapper name="Clock" size={14} />
                          {formatDistanceToNow(incident.created_at)}
                        </span>
                      </div>
                    </div>

                    <div className="text-left sm:text-right flex-shrink-0">
                      <p className="text-xs text-gray-400 dark:text-gray-500">{formatDate(incident.created_at)}</p>
                      <IconMapper name="ChevronRight" size={16} className="text-gray-400 mt-2 sm:ml-auto" />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Incident Detail Modal */}
      <Dialog open={isDetailModalOpen} onOpenChange={setIsDetailModalOpen}>
        <DialogContent size="lg">
          {selectedIncident && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
                  <IconMapper name="AlertTriangle" size={20} className="text-red-600 dark:text-red-400" />
                  Incident Details
                </DialogTitle>
              </DialogHeader>

              <DialogBody className="space-y-4">
                {/* Status & Severity */}
                <div className="flex gap-2">
                  <StatusBadge status={selectedIncident.status} />
                  <SeverityBadge severity={selectedIncident.severity} />
                </div>

                {/* Title */}
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Title</p>
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{selectedIncident.title}</p>
                </div>

                {/* Description */}
                {selectedIncident.description && (
                  <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Description</p>
                    <p className="text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap">
                      {selectedIncident.description}
                    </p>
                  </div>
                )}

                {/* Type */}
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Incident Type</p>
                  <p className="text-sm text-gray-900 dark:text-gray-100 capitalize">
                    {selectedIncident.type.replace('_', ' ')}
                  </p>
                </div>

                {/* Location & Personnel */}
                <div className="grid grid-cols-2 gap-3">
                  {selectedIncident.site_name && (
                    <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Site</p>
                      <p className="text-sm text-gray-900 dark:text-gray-100">{selectedIncident.site_name}</p>
                    </div>
                  )}
                  {selectedIncident.guard_name && (
                    <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Reported By</p>
                      <p className="text-sm text-gray-900 dark:text-gray-100">{selectedIncident.guard_name}</p>
                    </div>
                  )}
                </div>

                {/* Timestamps */}
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Reported</p>
                      <p className="text-gray-900 dark:text-gray-100">{formatDate(selectedIncident.created_at)}</p>
                    </div>
                    {selectedIncident.resolved_at && (
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Resolved</p>
                        <p className="text-gray-900 dark:text-gray-100">{formatDate(selectedIncident.resolved_at)}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Close Button */}
                <Button
                  onClick={() => setIsDetailModalOpen(false)}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  Close
                </Button>
              </DialogBody>
            </>
          )}
        </DialogContent>
      </Dialog>
    </ClientLayout>
  );
}
