import * as XLSX from 'xlsx';
import { LecturerHonorRecord, PeriodConfig, RekapJagaDetail } from '../types/honor';
import { toTerbilang } from './formatters';
import { buildRecordsFromRekapCsv, parseIntCell, parseRupiahCell } from '../data/defaultDataset';

export interface ParsedWorkbookResult {
  periodsAdded: PeriodConfig[];
  recordsByPeriod: Record<string, LecturerHonorRecord[]>;
  sheetNames: string[];
  summaryNote: string;
}

interface PersonelMeta {
  npp: string;
  nama: string;
  noRekening: string;
  namaBank: string;
}

function normalizeHeader(h: unknown): string {
  return String(h || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  for (const cand of candidates) {
    const idx = headers.findIndex((h) => h.includes(cand));
    if (idx !== -1) return idx;
  }
  return -1;
}

function extractPersonelLookup(wb: XLSX.WorkBook): Map<string, PersonelMeta> {
  const map = new Map<string, PersonelMeta>();
  const targetSheets = ['MASTER_PERSONEL', 'DaftarNama', 'DAFTAR_NAMA', 'PERSONEL'];

  for (const name of wb.SheetNames) {
    const isMatch = targetSheets.some((s) => name.toUpperCase().includes(s.toUpperCase()));
    if (!isMatch) continue;

    const sheet = wb.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    if (rows.length < 2) continue;

    // Locate header row within first 5 rows
    let headerIdx = 0;
    for (let r = 0; r < Math.min(5, rows.length); r++) {
      const joined = rows[r].map(normalizeHeader).join(' ');
      if (joined.includes('npp') || joined.includes('nama')) {
        headerIdx = r;
        break;
      }
    }

    const headers = rows[headerIdx].map(normalizeHeader);
    const nppCol = findColumnIndex(headers, ['npp', 'nip', 'kode']);
    const namaCol = findColumnIndex(headers, ['nama']);
    const rekCol = findColumnIndex(headers, ['rekening', 'no_rek', 'norek', 'account']);
    const bankCol = findColumnIndex(headers, ['bank']);

    if (nppCol === -1) continue;

    for (let r = headerIdx + 1; r < rows.length; r++) {
      const row = rows[r];
      const npp = String(row[nppCol] || '').trim();
      if (!npp) continue;
      const existing = map.get(npp);
      map.set(npp, {
        npp,
        nama: namaCol !== -1 ? String(row[namaCol] || existing?.nama || '').trim() : existing?.nama || '',
        noRekening:
          rekCol !== -1
            ? String(row[rekCol] || existing?.noRekening || '').trim()
            : existing?.noRekening || '',
        namaBank:
          bankCol !== -1
            ? String(row[bankCol] || existing?.namaBank || 'Bank Jateng').trim()
            : existing?.namaBank || 'Bank Jateng',
      });
    }
  }
  return map;
}

function extractRekapJagaLookup(wb: XLSX.WorkBook): Map<string, RekapJagaDetail> {
  const map = new Map<string, RekapJagaDetail>();
  const sheetName = wb.SheetNames.find((s) => s.toUpperCase().includes('REKAP_JUMLAH_JAGA'));
  if (!sheetName) return map;

  const sheet = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (rows.length < 2) return map;

  let headerIdx = 0;
  for (let r = 0; r < Math.min(6, rows.length); r++) {
    const joined = rows[r].map(normalizeHeader).join(' ');
    if (joined.includes('npp')) {
      headerIdx = r;
      break;
    }
  }

  const headers = rows[headerIdx].map(normalizeHeader);
  const nppCol = findColumnIndex(headers, ['npp']);
  if (nppCol === -1) return map;

  const utsKoorCol = findColumnIndex(headers, ['uts koordinator', 'uts_koor', 'koor uts']);
  const utsPendCol = findColumnIndex(headers, ['uts pendamping', 'uts pengawas', 'uts_pendamping']);
  const osceKoorCol = findColumnIndex(headers, ['osce koordinator', 'osce pengawas', 'osce_koor']);
  const oscePengujiCol = findColumnIndex(headers, ['osce penguji', 'osce_penguji']);
  const osceProbandusCol = findColumnIndex(headers, ['osce probandus', 'osce_probandus']);
  const uasKoorCol = findColumnIndex(headers, ['uas koordinator', 'uas_koor']);
  const uasPendCol = findColumnIndex(headers, ['uas pendamping', 'uas pengawas']);
  const socaCol = findColumnIndex(headers, ['soca']);
  const soalCol = findColumnIndex(headers, ['soal']);
  const koreksiCol = findColumnIndex(headers, ['koreksi']);
  const totalCol = findColumnIndex(headers, ['total']);

  for (let r = headerIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const npp = String(row[nppCol] || '').trim();
    if (!npp) continue;

    const utsKoor = utsKoorCol !== -1 ? parseIntCell(row[utsKoorCol] as string | number) : 0;
    const utsPend = utsPendCol !== -1 ? parseIntCell(row[utsPendCol] as string | number) : 0;
    const osceKoor = osceKoorCol !== -1 ? parseIntCell(row[osceKoorCol] as string | number) : 0;
    const oscePenguji = oscePengujiCol !== -1 ? parseIntCell(row[oscePengujiCol] as string | number) : 0;
    const osceProbandus = osceProbandusCol !== -1 ? parseIntCell(row[osceProbandusCol] as string | number) : 0;
    const uasKoor = uasKoorCol !== -1 ? parseIntCell(row[uasKoorCol] as string | number) : 0;
    const uasPend = uasPendCol !== -1 ? parseIntCell(row[uasPendCol] as string | number) : 0;
    const soca = socaCol !== -1 ? parseIntCell(row[socaCol] as string | number) : 0;
    const soal = soalCol !== -1 ? parseIntCell(row[soalCol] as string | number) : 0;
    const koreksi = koreksiCol !== -1 ? parseIntCell(row[koreksiCol] as string | number) : 0;
    const rawTotal = totalCol !== -1 ? parseIntCell(row[totalCol] as string | number) : 0;

    const computedTotal =
      utsKoor + utsPend + osceKoor + oscePenguji + osceProbandus + uasKoor + uasPend + soca;

    map.set(npp, {
      utsKoordinatorPengawas: utsKoor,
      utsPendamping: utsPend,
      osceKoordinatorPengawas: osceKoor,
      oscePenguji,
      osceProbandus,
      uasKoordinatorPengawas: uasKoor,
      uasPendamping: uasPend,
      socaPenguji: soca,
      pembuatanSoalKelas: soal,
      koreksiMhs: koreksi,
      totalJumlahJaga: rawTotal > 0 ? rawTotal : computedTotal,
    });
  }
  return map;
}

function parseSnapshotOrExamSheet(
  sheet: XLSX.WorkSheet,
  periodId: string,
  personelMap: Map<string, PersonelMeta>,
  rekapMap: Map<string, RekapJagaDetail>,
  taxPercent = 5
): LecturerHonorRecord[] {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
  if (rows.length < 2) return [];

  let headerIdx = -1;
  for (let r = 0; r < Math.min(8, rows.length); r++) {
    const joined = rows[r].map(normalizeHeader).join(' ');
    if (joined.includes('npp') && (joined.includes('nama') || joined.includes('honor'))) {
      headerIdx = r;
      break;
    }
  }
  if (headerIdx === -1) return [];

  const headers = rows[headerIdx].map(normalizeHeader);
  const nppCol = findColumnIndex(headers, ['npp', 'nip']);
  const namaCol = findColumnIndex(headers, ['nama']);
  const rekCol = findColumnIndex(headers, ['rekening', 'norek']);
  const panitiaCol = findColumnIndex(headers, ['panitia']);
  const osceCol = findColumnIndex(headers, ['osce']);
  const socaCol = findColumnIndex(headers, ['soca']);
  const soalCol = findColumnIndex(headers, ['honor soal', 'soal']);
  const koreksiCol = findColumnIndex(headers, ['honor koreksi', 'koreksi']);
  const koorCol = findColumnIndex(headers, ['koor', 'koordinator']);
  const pengawasCol = findColumnIndex(headers, ['pengawas']);
  const kotorCol = findColumnIndex(headers, ['honor kotor', 'total honor', 'bruto']);
  const pajakCol = findColumnIndex(headers, ['pajak']);
  const bersihCol = findColumnIndex(headers, ['honor bersih', 'diterima', 'netto']);

  if (nppCol === -1) return [];

  const records: LecturerHonorRecord[] = [];
  let seq = 1;

  for (let r = headerIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const npp = String(row[nppCol] || '').trim();
    if (!npp || npp.toLowerCase().includes('sub total') || npp.toLowerCase().includes('total')) continue;

    const meta = personelMap.get(npp);
    const nama = (namaCol !== -1 ? String(row[namaCol] || '') : meta?.nama || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!nama) continue;

    const noRekening =
      rekCol !== -1 && String(row[rekCol] || '').trim()
        ? String(row[rekCol]).trim()
        : meta?.noRekening || '';

    const honorPanitia = panitiaCol !== -1 ? parseRupiahCell(row[panitiaCol] as string | number) : 0;
    const honorOsce = osceCol !== -1 ? parseRupiahCell(row[osceCol] as string | number) : 0;
    const honorSoca = socaCol !== -1 ? parseRupiahCell(row[socaCol] as string | number) : 0;
    const honorSoal = soalCol !== -1 ? parseRupiahCell(row[soalCol] as string | number) : 0;
    const honorKoreksi = koreksiCol !== -1 ? parseRupiahCell(row[koreksiCol] as string | number) : 0;
    const honorKoorPengawas = koorCol !== -1 ? parseRupiahCell(row[koorCol] as string | number) : 0;
    const honorPengawas =
      pengawasCol !== -1 && pengawasCol !== koorCol
        ? parseRupiahCell(row[pengawasCol] as string | number)
        : 0;

    const sumComponents =
      honorPanitia +
      honorOsce +
      honorSoca +
      honorSoal +
      honorKoreksi +
      honorKoorPengawas +
      honorPengawas;

    const rawKotor = kotorCol !== -1 ? parseRupiahCell(row[kotorCol] as string | number) : 0;
    const honorKotor = rawKotor > 0 ? rawKotor : sumComponents;
    if (honorKotor <= 0) continue;

    const rawPajak = pajakCol !== -1 ? parseRupiahCell(row[pajakCol] as string | number) : 0;
    const pajakNominal = rawPajak > 0 ? rawPajak : Math.round((honorKotor * taxPercent) / 100);
    const rawBersih = bersihCol !== -1 ? parseRupiahCell(row[bersihCol] as string | number) : 0;
    const honorBersih = rawBersih > 0 ? rawBersih : honorKotor - pajakNominal;

    const rekapFromSheet = rekapMap.get(npp);
    const jumlahKoor = rekapFromSheet?.utsKoordinatorPengawas || (honorKoorPengawas > 0 ? Math.round(honorKoorPengawas / 30000) : 0);
    const jumlahPengawas = rekapFromSheet?.utsPendamping || (honorPengawas > 0 ? Math.round(honorPengawas / 20000) : 0);
    const jumlahSoalKelas = rekapFromSheet?.pembuatanSoalKelas || (honorSoal > 0 ? Math.round(honorSoal / 25000) : 0);
    const jumlahKoreksiMhs = rekapFromSheet?.koreksiMhs || (honorKoreksi > 0 ? Math.round(honorKoreksi / 2000) : 0);

    const rekapJaga: RekapJagaDetail = rekapFromSheet || {
      utsKoordinatorPengawas: jumlahKoor,
      utsPendamping: jumlahPengawas,
      osceKoordinatorPengawas: 0,
      oscePenguji: honorOsce > 0 ? Math.max(1, Math.round(honorOsce / 200000)) : 0,
      osceProbandus: 0,
      uasKoordinatorPengawas: 0,
      uasPendamping: 0,
      socaPenguji: honorSoca > 0 ? Math.max(1, Math.round(honorSoca / 200000)) : 0,
      pembuatanSoalKelas: jumlahSoalKelas,
      koreksiMhs: jumlahKoreksiMhs,
      totalJumlahJaga: jumlahKoor + jumlahPengawas + (honorOsce > 0 ? 1 : 0) + (honorSoca > 0 ? 1 : 0),
    };

    records.push({
      id: `${periodId}__${npp}`,
      no: seq++,
      npp,
      nama,
      noRekening,
      namaBank: meta?.namaBank || 'Bank Jateng',
      periodId,
      honorPanitia,
      honorOsce,
      honorSoca,
      honorSoal,
      jumlahSoalKelas,
      honorKoreksi,
      jumlahKoreksiMhs,
      honorKoorPengawas,
      jumlahKoorPengawas: jumlahKoor,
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
  }

  return records;
}

/**
 * Membaca file Excel (.xlsx/.xls) atau CSV secara Read-Only tanpa mengubah sumber data asli.
 * Mendukung format Rekapitulasi CSV maupun workbook multi-sheet Perhitungan.xlsx.
 */
export async function parseSpreadsheetFile(file: File, taxPercent = 5): Promise<ParsedWorkbookResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const periodId = `IMP-${Date.now()}`;
    const parsed = buildRecordsFromRekapCsv(text, periodId, taxPercent);
    const period: PeriodConfig = {
      id: periodId,
      label: parsed.detectedTitle || `Impor CSV: ${file.name}`,
      type: 'UTS',
      semester: 'Gasal 2026/2027',
      sourceSheet: file.name,
      faculty: 'Fakultas Ilmu Komputer',
      university: 'Universitas Dian Nuswantoro',
      signatoryKetua: parsed.detectedKetua || 'Sukma Ayu Septianingrum, M.Kom.',
      signatoryWadek: parsed.detectedWadek || 'Dr. Eni Mahawati, M.Kes',
      signatoryDekan: parsed.detectedDekan || 'Dr. dr. Setyo Trisnadi, Sp.KF., S.H., M.H.',
    };

    return {
      periodsAdded: [period],
      recordsByPeriod: { [periodId]: parsed.records },
      sheetNames: [file.name],
      summaryNote: `Berhasil membaca ${parsed.records.length} data dosen dari ${file.name} (Read-Only).`,
    };
  }

  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });

  const personelMap = extractPersonelLookup(wb);
  const rekapMap = extractRekapJagaLookup(wb);

  const periodsAdded: PeriodConfig[] = [];
  const recordsByPeriod: Record<string, LecturerHonorRecord[]> = {};

  // Check if single-sheet standard CSV/XLSX Rekapitulasi
  const firstSheet = wb.Sheets[wb.SheetNames[0]];
  const firstCsv = XLSX.utils.sheet_to_csv(firstSheet);
  if (firstCsv.toUpperCase().includes('REKAPITULASI HONORARIUM')) {
    const periodId = `IMP-${Date.now()}`;
    const parsed = buildRecordsFromRekapCsv(firstCsv, periodId, taxPercent);
    // Merge rekening from personelMap if available
    const merged = parsed.records.map((rec) => {
      const meta = personelMap.get(rec.npp);
      const rekap = rekapMap.get(rec.npp);
      return {
        ...rec,
        noRekening: meta?.noRekening || rec.noRekening,
        namaBank: meta?.namaBank || rec.namaBank,
        rekapJaga: rekap || rec.rekapJaga,
      };
    });

    periodsAdded.push({
      id: periodId,
      label: parsed.detectedTitle || `Impor Excel: ${file.name}`,
      type: 'UTS',
      semester: 'Gasal 2026/2027',
      sourceSheet: wb.SheetNames[0],
      faculty: 'Fakultas Ilmu Komputer',
      university: 'Universitas Dian Nuswantoro',
      signatoryKetua: parsed.detectedKetua || 'Sukma Ayu Septianingrum, M.Kom.',
      signatoryWadek: parsed.detectedWadek || 'Dr. Eni Mahawati, M.Kes',
      signatoryDekan: parsed.detectedDekan || 'Dr. dr. Setyo Trisnadi, Sp.KF., S.H., M.H.',
    });
    recordsByPeriod[periodId] = merged;

    return {
      periodsAdded,
      recordsByPeriod,
      sheetNames: wb.SheetNames,
      summaryNote: `Berhasil membaca ${merged.length} dosen dari sheet "${wb.SheetNames[0]}".`,
    };
  }

  // Multi-sheet Perhitungan.xlsx extraction
  const examSheetCandidates: Array<{ sheetName: string; type: PeriodConfig['type']; targetId: string; label: string }> = [
    { sheetName: 'SNAPSHOT_SISTEM', type: 'UTS', targetId: 'UTS-20261', label: 'Snapshot Sistem (Perhitungan.xlsx)' },
    { sheetName: 'UTS', type: 'UTS', targetId: 'UTS-20261', label: 'UTS Gasal 2026/2027 (Sheet UTS)' },
    { sheetName: 'UAS', type: 'UAS', targetId: 'UAS-20261', label: 'UAS Gasal 2026/2027 (Sheet UAS)' },
    { sheetName: 'OSCE', type: 'OSCE', targetId: 'OSCE-20261', label: 'OSCE Gasal 2026/2027 (Sheet OSCE)' },
    { sheetName: 'SOCA', type: 'SOCA', targetId: 'SOCA-20261', label: 'SOCA Gasal 2026/2027 (Sheet SOCA)' },
  ];

  let totalLoaded = 0;
  for (const cand of examSheetCandidates) {
    const matchedName = wb.SheetNames.find(
      (s) => s.trim().toUpperCase() === cand.sheetName.toUpperCase()
    );
    if (!matchedName) continue;

    const sheetRecords = parseSnapshotOrExamSheet(
      wb.Sheets[matchedName],
      cand.targetId,
      personelMap,
      rekapMap,
      taxPercent
    );
    if (sheetRecords.length > 0) {
      recordsByPeriod[cand.targetId] = sheetRecords;
      totalLoaded += sheetRecords.length;
      periodsAdded.push({
        id: cand.targetId,
        label: cand.label,
        type: cand.type,
        semester: 'Gasal 2026/2027',
        sourceSheet: matchedName,
        faculty: 'Fakultas Ilmu Komputer',
        university: 'Universitas Dian Nuswantoro',
        signatoryKetua: 'Sukma Ayu Septianingrum, M.Kom.',
        signatoryWadek: 'Dr. Eni Mahawati, M.Kes',
        signatoryDekan: 'Dr. dr. Setyo Trisnadi, Sp.KF., S.H., M.H.',
      });
    }
  }

  return {
    periodsAdded,
    recordsByPeriod,
    sheetNames: wb.SheetNames,
    summaryNote:
      totalLoaded > 0
        ? `Berhasil memuat ${totalLoaded} data honorarium dari ${periodsAdded.length} sheet (${wb.SheetNames.join(', ')}).`
        : `File "${file.name}" terbaca (${wb.SheetNames.length} sheet), namun tidak ditemukan kolom NPP/Honor yang sesuai.`,
  };
}
