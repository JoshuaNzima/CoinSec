import type { QrCheckpoint, QrCodeTotals, QrSite, QrZone } from './qrCodeTypes';

// ===================================================================
// QR code display helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The derivations the page used to compute inline - flattening four zones into
// a site list, splitting it by whether a QR exists, filtering the checkpoints
// the paginator sent down to the QR ones, and the caption under each row. Kept
// in one module so the stats row and the two panels cannot disagree about what
// "sites with QR" means (standard S8).
// ===================================================================

/** The `type` a checkpoint must carry to appear on this page's QR list. */
const QR_CHECKPOINT_TYPE = 'qr';

/** Every site across every zone, in the order the controller sent the zones. */
export function flattenSites(zones: QrZone[]): QrSite[] {
  return zones.flatMap((zone) => zone.sites ?? []);
}

/** The site list split by whether a QR code has been generated for it. */
export function splitSitesByQr(sites: QrSite[]): { withQr: QrSite[]; withoutQr: QrSite[] } {
  const withQr: QrSite[] = [];
  const withoutQr: QrSite[] = [];

  sites.forEach((site) => {
    if (site.qr_code) {
      withQr.push(site);
    } else {
      withoutQr.push(site);
    }
  });

  return { withQr, withoutQr };
}

/**
 * The checkpoints that carry a QR code.
 *
 * NFC checkpoints are on the same table and the same paginator, and they have
 * no QR to print, so they are filtered out here rather than at each call site.
 */
export function selectQrCheckpoints(checkpoints: QrCheckpoint[]): QrCheckpoint[] {
  return checkpoints.filter((checkpoint) => checkpoint.type === QR_CHECKPOINT_TYPE);
}

/** How many of the given checkpoints are switched on. */
export function countActive(checkpoints: QrCheckpoint[]): number {
  return checkpoints.filter((checkpoint) => checkpoint.is_active).length;
}

/** The five figures the stats row shows, derived once from the payload. */
export function summariseQrCodes(zones: QrZone[], checkpoints: QrCheckpoint[]): QrCodeTotals {
  const sites = flattenSites(zones);
  const { withQr, withoutQr } = splitSitesByQr(sites);
  const qrCheckpoints = selectQrCheckpoints(checkpoints);

  return {
    zones: zones.length,
    sites: sites.length,
    sitesWithQr: withQr.length,
    sitesWithoutQr: withoutQr.length,
    checkpoints: qrCheckpoints.length,
    activeCheckpoints: countActive(qrCheckpoints),
  };
}

/** The site and client a checkpoint sits on, for the row's second line. */
export function checkpointLocationLabel(checkpoint: QrCheckpoint): string {
  const site = checkpoint.site;
  if (!site) return 'No site recorded';

  return site.client ? `${site.name} - ${site.client.name}` : site.name;
}

/** The zone row's caption: its code, then how much is in it. */
export function zoneSummaryLabel(zone: QrZone): string {
  const siteCount = zone.sites?.length ?? 0;
  const parts = [zone.code ? `Code ${zone.code}` : 'No code'];
  parts.push(`${siteCount} ${siteCount === 1 ? 'site' : 'sites'}`);
  return parts.join(' - ');
}

/** `1 site` / `4 sites`, so no counter prints a bare `1 sites`. */
export function countLabel(total: number, noun: string): string {
  return `${total} ${noun}${total === 1 ? '' : 's'}`;
}
