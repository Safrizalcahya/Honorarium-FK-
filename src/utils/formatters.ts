const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function convertBelowThousand(n: number): string {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${SATUAN[n - 10]} Belas`;
  if (n < 100) {
    const puluh = Math.floor(n / 10);
    const sisa = n % 10;
    return `${SATUAN[puluh]} Puluh${sisa ? ` ${SATUAN[sisa]}` : ''}`;
  }
  const ratus = Math.floor(n / 100);
  const sisa = n % 100;
  const prefix = ratus === 1 ? 'Seratus' : `${SATUAN[ratus]} Ratus`;
  return `${prefix}${sisa ? ` ${convertBelowThousand(sisa)}` : ''}`;
}

function terbilangCore(n: number): string {
  if (n === 0) return '';
  if (n < 1000) return convertBelowThousand(n);
  if (n < 1_000_000) {
    const ribu = Math.floor(n / 1000);
    const sisa = n % 1000;
    const prefix = ribu === 1 ? 'Seribu' : `${terbilangCore(ribu)} Ribu`;
    return `${prefix}${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1_000_000_000) {
    const juta = Math.floor(n / 1_000_000);
    const sisa = n % 1_000_000;
    return `${terbilangCore(juta)} Juta${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  if (n < 1_000_000_000_000) {
    const miliar = Math.floor(n / 1_000_000_000);
    const sisa = n % 1_000_000_000;
    return `${terbilangCore(miliar)} Miliar${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
  }
  const triliun = Math.floor(n / 1_000_000_000_000);
  const sisa = n % 1_000_000_000_000;
  return `${terbilangCore(triliun)} Triliun${sisa ? ` ${terbilangCore(sisa)}` : ''}`;
}

/**
 * Mengonversi angka nominal Rupiah menjadi kalimat Terbilang Bahasa Indonesia resmi.
 * Mendukung nominal hingga Triliunan sehingga tidak pernah menghasilkan "Diluar Batas".
 */
export function toTerbilang(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  if (rounded === 0) return 'Nol Rupiah';
  const words = terbilangCore(rounded).replace(/\s+/g, ' ').trim();
  return `${words} Rupiah`;
}

export function formatRupiah(amount: number): string {
  const rounded = Math.round(amount || 0);
  return 'Rp' + rounded.toLocaleString('id-ID');
}

export function formatNumber(value: number): string {
  return Math.round(value || 0).toLocaleString('id-ID');
}

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatTanggalIndonesia(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (isNaN(year) || isNaN(monthIdx) || isNaN(day) || !BULAN_ID[monthIdx]) {
    return isoDate;
  }
  return `${day} ${BULAN_ID[monthIdx]} ${year}`;
}

export function formatDateTimeIndonesia(isoString: string): string {
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return isoString;
  const day = d.getDate();
  const month = BULAN_ID[d.getMonth()];
  const year = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hh}:${mm} WIB`;
}

export function sanitizeFilename(text: string): string {
  return text
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}
