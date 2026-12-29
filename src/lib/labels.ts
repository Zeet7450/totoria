import type { Lang } from './i18n';

export function formatCategoryLabel(category: string, lang: Lang): string {
  switch (category) {
    case 'ORGANIK':
      return lang === 'en' ? 'Green · Organic' : 'Hijau · Organik';
    case 'ANORGANIK':
      return lang === 'en' ? 'Yellow · Inorganic' : 'Kuning · Anorganik';
    case 'B3':
      return lang === 'en' ? 'Red · Hazardous (B3)' : 'Merah · B3';
    case 'RESIDU':
      return lang === 'en' ? 'Gray · Residual' : 'Abu-abu · Residu';
    default:
      return category;
  }
}

export function formatOrganicMethod(method: string, lang: Lang): string {
  switch (method) {
    case 'KOMPOSTER':
      return lang === 'en' ? 'Composter' : 'Komposter';
    case 'BIOPORI':
      return 'Biopori';
    case 'MAGGOT':
      return 'Maggot BSF';
    default:
      return method;
  }
}

export function formatProofStatus(status: string, lang: Lang): string {
  switch (status) {
    case 'APPROVED':
      return lang === 'en' ? 'Approved' : 'Disetujui';
    case 'REJECTED':
      return lang === 'en' ? 'Rejected' : 'Ditolak';
    case 'PENDING_RT':
    default:
      return lang === 'en' ? 'Pending RT' : 'Menunggu RT';
  }
}

export function formatComplianceStage(stage: string, lang: Lang): string {
  switch (stage) {
    case 'PATUH':
      return lang === 'en' ? 'Compliant' : 'Patuh';
    case 'SP1':
      return lang === 'en' ? 'Warning SP1' : 'Peringatan SP1';
    case 'REVIEW_RT':
      return lang === 'en' ? 'RT Review' : 'Tinjauan RT';
    case 'DENDA_100K':
      return lang === 'en' ? 'Fine Rp100,000' : 'Denda Rp100.000';
    case 'DENDA_200K':
      return lang === 'en' ? 'Fine Rp200,000' : 'Denda Rp200.000';
    case 'IZIN_BEPERGIAN':
      return lang === 'en' ? 'Travel Pause' : 'Izin Bepergian';
    case 'RESOLVED':
      return lang === 'en' ? 'Resolved' : 'Selesai';
    default:
      return stage;
  }
}

export function formatResidentStatus(stage: string, lang: Lang): string {
  switch (stage) {
    case 'PATUH':
      return lang === 'en' ? 'Active Sorter' : 'Aktif Memilah';
    case 'SP1':
      return lang === 'en' ? 'Friendly Reminder' : 'Pengingat SP1';
    case 'REVIEW_RT':
      return lang === 'en' ? 'RT Check' : 'Tinjauan RT';
    case 'DENDA_100K':
      return lang === 'en' ? 'Fine Rp100,000' : 'Denda Rp100.000';
    case 'DENDA_200K':
      return lang === 'en' ? 'Fine Rp200,000' : 'Denda Rp200.000';
    case 'IZIN_BEPERGIAN':
      return lang === 'en' ? 'Travel Pause' : 'Izin Bepergian';
    default:
      return stage;
  }
}

export function formatTruckStatus(status: string | undefined, lang: Lang): string {
  switch (status) {
    case 'RUNNING':
      return lang === 'en' ? 'On Route' : 'Sedang Jalan';
    case 'COMPLETED':
      return lang === 'en' ? 'Completed' : 'Selesai';
    case 'IDLE':
    default:
      return lang === 'en' ? 'Standby' : 'Siap Jalan';
  }
}

export function formatTriggerReason(raw: string, lang: 'id' | 'en'): string {
  const catMatch = raw.match(/^(ORGANIK|ANORGANIK|B3|RESIDU)\s+(\d+)\s*(%|jam)/i);
  if (catMatch) {
    const catKey = catMatch[1].toUpperCase();
    const val = catMatch[2];
    const unit = catMatch[3].toLowerCase();
    const catLabel = formatCategoryLabel(catKey, lang);
    if (unit === 'jam') {
      return lang === 'en' ? `${catLabel} ${val}h` : `${catLabel} ${val} jam`;
    }
    return `${catLabel} ${val}%`;
  }
  return lang === 'en' ? raw.replace(/\bjam\b/gi, 'h') : raw;
}

export function resolveSafeNextPath(rawNext: string | null, role: string | undefined): string {
  const defaultHome = role === 'RT' ? '/rt' : role === 'TRUK' ? '/truk' : '/warga';
  if (
    !rawNext ||
    !rawNext.startsWith('/') ||
    rawNext.startsWith('//') ||
    rawNext.includes('\\')
  ) {
    return defaultHome;
  }

  const cleanPath = rawNext.split(/[?#]/)[0] ?? '';
  const allowedByRole: Record<string, readonly string[]> = {
    WARGA: ['/warga'],
    RT: ['/rt', '/simulator'],
    TRUK: ['/truk', '/simulator'],
  };

  const allowed = role ? allowedByRole[role] ?? [] : [];
  const isAllowed = allowed.some(
    (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`),
  );
  return isAllowed ? rawNext : defaultHome;
}
