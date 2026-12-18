import { LecturerHonorRecord, PeriodConfig, RekapJagaDetail } from '../types/honor';
import { toTerbilang } from '../utils/formatters';

export const DEFAULT_PERIODS: PeriodConfig[] = [
  {
    id: 'UTS-20261',
    label: 'UTS Gasal 2026/2027 (UTS & OSCE)',
    type: 'UTS',
    semester: 'Gasal 2026/2027',
    sourceSheet: '20261_Pengajuan_UTS-OSCE',
    faculty: 'Fakultas Kedokteran / Fakultas Ilmu Komputer',
    university: 'Universitas Dian Nuswantoro',
    signatoryKetua: 'Sukma Ayu Septianingrum, M.Kom.',
    signatoryWadek: 'Dr. Eni Mahawati, M.Kes',
    signatoryDekan: 'Dr. dr. Setyo Trisnadi, Sp.KF., S.H., M.H.',
  },
  {
    id: 'OSCE-20261',
    label: 'OSCE Gasal 2026/2027 (Khusus Peserta OSCE)',
    type: 'OSCE',
    semester: 'Gasal 2026/2027',
    sourceSheet: 'OSCE',
    faculty: 'Fakultas Kedokteran / Fakultas Ilmu Komputer',
    university: 'Universitas Dian Nuswantoro',
    signatoryKetua: 'Sukma Ayu Septianingrum, M.Kom.',
    signatoryWadek: 'Dr. Eni Mahawati, M.Kes',
    signatoryDekan: 'Dr. dr. Setyo Trisnadi, Sp.KF., S.H., M.H.',
  },
  {
    id: 'UAS-20261',
    label: 'UAS Gasal 2026/2027',
    type: 'UAS',
    semester: 'Gasal 2026/2027',
    sourceSheet: 'UAS',
    faculty: 'Fakultas Ilmu Komputer',
    university: 'Universitas Dian Nuswantoro',
    signatoryKetua: 'Sukma Ayu Septianingrum, M.Kom.',
    signatoryWadek: 'Dr. Eni Mahawati, M.Kes',
    signatoryDekan: 'Dr. dr. Setyo Trisnadi, Sp.KF., S.H., M.H.',
  },
  {
    id: 'SOCA-20261',
    label: 'SOCA Gasal 2026/2027',
    type: 'SOCA',
    semester: 'Gasal 2026/2027',
    sourceSheet: 'SOCA',
    faculty: 'Fakultas Kedokteran',
    university: 'Universitas Dian Nuswantoro',
    signatoryKetua: 'Sukma Ayu Septianingrum, M.Kom.',
    signatoryWadek: 'Dr. Eni Mahawati, M.Kes',
    signatoryDekan: 'Dr. dr. Setyo Trisnadi, Sp.KF., S.H., M.H.',
  },
];

export function parseRupiahCell(val: string | number | undefined | null): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : Math.round(val);
  if (!val) return 0;
  const cleaned = String(val)
    .replace(/Rp/gi, '')
    .replace(/\s+/g, '')
    .replace(/\./g, '')
    .replace(/,/g, '.');
  const num = Number(cleaned);
  return isNaN(num) ? 0 : Math.round(num);
}

export function parseIntCell(val: string | number | undefined | null): number {
  if (typeof val === 'number') return isNaN(val) ? 0 : Math.round(val);
  if (!val) return 0;
  const num = Number(String(val).replace(/[^0-9.-]/g, ''));
  return isNaN(num) ? 0 : Math.round(num);
}

function parseCsvLines(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
        if (ch === '\r') i++;
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\r') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows;
}

function estimateOsceBreakdown(honorOsce: number, honorKoor: number, honorPengawas: number): {
  osceKoordinatorPengawas: number;
  oscePenguji: number;
  osceProbandus: number;
} {
  if (honorOsce <= 0) {
    return { osceKoordinatorPengawas: 0, oscePenguji: 0, osceProbandus: 0 };
  }
  // Estimasi sesi OSCE berdasarkan tarif standar apabila sheet REKAP_JUMLAH_JAGA belum diimpor terpisah
  const sesiPenguji = Math.max(1, Math.round(honorOsce / 200000));
  const sesiKoor = honorKoor > 0 ? Math.min(2, Math.round(honorKoor / 30000)) : 0;
  const sesiProbandus = honorPengawas > 0 && honorOsce < 400000 ? 1 : 0;
  return {
    osceKoordinatorPengawas: sesiKoor,
    oscePenguji: sesiPenguji,
    osceProbandus: sesiProbandus,
  };
}

export function buildRecordsFromRekapCsv(
  csvText: string,
  periodId: string,
  taxPercent = 5
): {
  records: LecturerHonorRecord[];
  detectedTitle?: string;
  detectedKetua?: string;
  detectedWadek?: string;
  detectedDekan?: string;
} {
  const rows = parseCsvLines(csvText);
  let detectedTitle: string | undefined;
  let detectedKetua: string | undefined;
  let detectedWadek: string | undefined;
  let detectedDekan: string | undefined;

  const records: LecturerHonorRecord[] = [];

  for (const cols of rows) {
    const joined = cols.join(' ').trim();
    if (!joined) continue;

    if (joined.toUpperCase().includes('REKAPITULASI HONORARIUM')) {
      detectedTitle = cols.find((c) => c.toUpperCase().includes('REKAPITULASI')) || joined;
      continue;
    }

    const noVal = Number(cols[0]);
    const npp = (cols[1] || '').trim();
    const nama = (cols[2] || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

    if (!isNaN(noVal) && noVal > 0 && npp && nama) {
      const honorPanitia = parseRupiahCell(cols[3]);
      const honorOsce = parseRupiahCell(cols[4]);
      const honorSoal = parseRupiahCell(cols[5]);
      const jumlahSoalKelas = parseIntCell(cols[6]);
      const honorKoreksi = parseRupiahCell(cols[7]);
      const jumlahKoreksiMhs = parseIntCell(cols[8]);
      const honorKoorPengawas = parseRupiahCell(cols[9]);
      const jumlahKoorPengawas = parseIntCell(cols[10]);
      const honorPengawas = parseRupiahCell(cols[11]);
      const jumlahPengawas = parseIntCell(cols[12]);

      const rawKotor = parseRupiahCell(cols[13]);
      const honorKotor =
        rawKotor > 0
          ? rawKotor
          : honorPanitia + honorOsce + honorSoal + honorKoreksi + honorKoorPengawas + honorPengawas;

      const rawPajak = parseRupiahCell(cols[14]);
      const pajakNominal = rawPajak > 0 && taxPercent === 5 ? rawPajak : Math.round((honorKotor * taxPercent) / 100);
      const rawBersih = parseRupiahCell(cols[15]);
      const honorBersih = rawBersih > 0 && taxPercent === 5 ? rawBersih : honorKotor - pajakNominal;

      const osceEst = estimateOsceBreakdown(honorOsce, honorKoorPengawas, honorPengawas);
      const totalJumlahJaga =
        jumlahKoorPengawas +
        jumlahPengawas +
        osceEst.osceKoordinatorPengawas +
        osceEst.oscePenguji +
        osceEst.osceProbandus;

      const rekapJaga: RekapJagaDetail = {
        utsKoordinatorPengawas: jumlahKoorPengawas,
        utsPendamping: jumlahPengawas,
        osceKoordinatorPengawas: osceEst.osceKoordinatorPengawas,
        oscePenguji: osceEst.oscePenguji,
        osceProbandus: osceEst.osceProbandus,
        uasKoordinatorPengawas: 0,
        uasPendamping: 0,
        socaPenguji: 0,
        pembuatanSoalKelas: jumlahSoalKelas,
        koreksiMhs: jumlahKoreksiMhs,
        totalJumlahJaga,
      };

      records.push({
        id: `${periodId}__${npp}`,
        no: noVal,
        npp,
        nama,
        noRekening: '',
        namaBank: 'Bank Jateng',
        periodId,
        honorPanitia,
        honorOsce,
        honorSoca: 0,
        honorSoal,
        jumlahSoalKelas,
        honorKoreksi,
        jumlahKoreksiMhs,
        honorKoorPengawas,
        jumlahKoorPengawas,
        honorPengawas,
        jumlahPengawas,
        honorKotor,
        pajakPersen: taxPercent,
        pajakNominal,
        honorBersih,
        terbilang: toTerbilang(honorBersih),
        rekapJaga,
        status: 'Belum Generate',
      });
    } else {
      // Detect signatory footer rows
      if (cols[1] && cols[1].includes('Eni Mahawati')) detectedWadek = cols[1].trim();
      if (cols[12] && cols[12].includes('Sukma Ayu')) detectedKetua = cols[12].trim();
      if (cols[5] && cols[5].includes('Setyo Trisnadi')) detectedDekan = cols[5].trim();
    }
  }

  return { records, detectedTitle, detectedKetua, detectedWadek, detectedDekan };
}

export async function loadInitialDataset(): Promise<{
  recordsByPeriod: Record<string, LecturerHonorRecord[]>;
  periods: PeriodConfig[];
}> {
  let csvText = '';
  try {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const assetUrl = `${baseUrl.endsWith('/') ? baseUrl : baseUrl + '/'}assets/aistudio/20261_Pengajuan_UTS-OSCE_ffd252a2`;
    const res = await fetch(assetUrl);
    if (res.ok) {
      csvText = await res.text();
    }
  } catch {
    // Fallback below if asset fetch unavailable
  }

  const parsed = csvText ? buildRecordsFromRekapCsv(csvText, 'UTS-20261', 5) : { records: [] };
  const utsRecords = parsed.records;

  // Build OSCE-20261 subset from real records that have OSCE component > 0
  const osceRecords: LecturerHonorRecord[] = utsRecords
    .filter((r) => r.honorOsce > 0)
    .map((r, idx) => {
      const honorKotor = r.honorOsce;
      const pajakNominal = Math.round((honorKotor * r.pajakPersen) / 100);
      const honorBersih = honorKotor - pajakNominal;
      return {
        ...r,
        id: `OSCE-20261__${r.npp}`,
        no: idx + 1,
        periodId: 'OSCE-20261',
        honorPanitia: 0,
        honorSoal: 0,
        jumlahSoalKelas: 0,
        honorKoreksi: 0,
        jumlahKoreksiMhs: 0,
        honorKoorPengawas: 0,
        jumlahKoorPengawas: 0,
        honorPengawas: 0,
        jumlahPengawas: 0,
        honorKotor,
        pajakNominal,
        honorBersih,
        terbilang: toTerbilang(honorBersih),
        rekapJaga: {
          ...r.rekapJaga,
          utsKoordinatorPengawas: 0,
          utsPendamping: 0,
          pembuatanSoalKelas: 0,
          koreksiMhs: 0,
          totalJumlahJaga:
            r.rekapJaga.osceKoordinatorPengawas +
            r.rekapJaga.oscePenguji +
            r.rekapJaga.osceProbandus,
        },
      };
    });

  return {
    periods: DEFAULT_PERIODS,
    recordsByPeriod: {
      'UTS-20261': utsRecords,
      'OSCE-20261': osceRecords,
      'UAS-20261': [],
      'SOCA-20261': [],
    },
  };
}
