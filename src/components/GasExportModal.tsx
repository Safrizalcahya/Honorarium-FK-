import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';

interface GasExportModalProps {
  onClose: () => void;
}

const CODE_GS = `/**
 * SISTEM SLIP HONOR OTOMATIS - UNIVERSITAS DIAN NUSWANTORO
 * Mode: Read-Only terhadap Spreadsheet Sumber (tidak mengubah rumus/nilai asli)
 * Sheet Sumber: DaftarNama, MASTER_PERSONEL, REKAP_JUMLAH_JAGA, SNAPSHOT_SISTEM, UTS, UAS, OSCE, SOCA
 */

const CONFIG = {
  SPREADSHEET_ID: 'GANTI_DENGAN_ID_SPREADSHEET_PERHITUNGAN',
  DRIVE_FOLDER_ID: 'GANTI_DENGAN_ID_FOLDER_GOOGLE_DRIVE_SLIP_PDF',
  TAX_RATE: 0.05,
  UNIVERSITY_NAME: 'UNIVERSITAS DIAN NUSWANTORO',
  FACULTY_NAME: 'FAKULTAS ILMU KOMPUTER',
};

function doGet() {
  return HtmlService.createTemplateFromFile('Index')
    .evaluate()
    .setTitle('Sistem Slip Honor Otomatis - UDINUS')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Mengambil daftar periode ujian yang tersedia pada spreadsheet sumber.
 */
function getAvailablePeriods() {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const candidates = ['SNAPSHOT_SISTEM', 'UTS', 'UAS', 'OSCE', 'SOCA'];
  return candidates.filter((name) => ss.getSheetByName(name) !== null);
}

/**
 * Membaca data honorarium dosen & rekap jumlah jaga secara Read-Only berdasarkan sheet periode.
 */
function getLecturersByPeriod(sheetName) {
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];

  const personelMap = buildPersonelMap_(ss);
  const rekapMap = buildRekapJagaMap_(ss);
  const rows = sheet.getDataRange().getValues();
  const result = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const npp = String(row[1] || '').trim();
    const nama = String(row[2] || '').trim();
    if (!npp || !nama || npp.toLowerCase().includes('sub total')) continue;

    const personel = personelMap[npp] || {};
    const rekap = rekapMap[npp] || {};
    const honorKotor = Number(row[13]) || 0;
    const pajak = Math.round(honorKotor * CONFIG.TAX_RATE);
    const honorBersih = honorKotor - pajak;

    result.push({
      npp,
      nama,
      noRekening: personel.noRekening || '-',
      honorPanitia: Number(row[3]) || 0,
      honorOsce: Number(row[4]) || 0,
      honorSoal: Number(row[5]) || 0,
      soalKelas: Number(row[6]) || 0,
      honorKoreksi: Number(row[7]) || 0,
      koreksiMhs: Number(row[8]) || 0,
      honorKoorPengawas: Number(row[9]) || 0,
      koorKelas: Number(row[10]) || 0,
      honorPengawas: Number(row[11]) || 0,
      pengawasKelas: Number(row[12]) || 0,
      honorKotor,
      pajak,
      honorBersih,
      terbilang: toTerbilang_(honorBersih),
      rekapJaga: rekap,
    });
  }
  return result;
}

/**
 * Menghasilkan file PDF 2 halaman per dosen dan menyimpannya ke Google Drive.
 */
function generateSlipsToDrive(periodSheet, selectedNpps, options) {
  const lecturers = getLecturersByPeriod(periodSheet).filter((d) =>
    selectedNpps.includes(d.npp)
  );
  const folder = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID);
  const generated = [];

  lecturers.forEach((dosen) => {
    const html = buildTwoPageSlipHtml_(dosen, periodSheet, options);
    const blob = Utilities.newBlob(html, 'text/html', 'slip.html')
      .getAs('application/pdf')
      .setName('Slip_Honor_' + periodSheet + '_' + dosen.npp + '_' + dosen.nama.replace(/[^a-zA-Z0-9]/g, '_') + '.pdf');

    const file = folder.createFile(blob);
    generated.push({
      npp: dosen.npp,
      nama: dosen.nama,
      fileId: file.getId(),
      fileUrl: file.getUrl(),
      downloadUrl: 'https://drive.google.com/uc?export=download&id=' + file.getId(),
    });
  });

  return generated;
}

function buildPersonelMap_(ss) {
  const map = {};
  const sheet = ss.getSheetByName('MASTER_PERSONEL') || ss.getSheetByName('DaftarNama');
  if (!sheet) return map;
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    const npp = String(rows[i][0] || '').trim();
    if (!npp) continue;
    map[npp] = { nama: rows[i][1] || '', noRekening: rows[i][2] || '' };
  }
  return map;
}

function buildRekapJagaMap_(ss) {
  const map = {};
  const sheet = ss.getSheetByName('REKAP_JUMLAH_JAGA');
  if (!sheet) return map;
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    const npp = String(rows[i][0] || '').trim();
    if (!npp) continue;
    map[npp] = {
      utsKoor: Number(rows[i][2]) || 0,
      utsPendamping: Number(rows[i][3]) || 0,
      osceKoor: Number(rows[i][4]) || 0,
      oscePenguji: Number(rows[i][5]) || 0,
      osceProbandus: Number(rows[i][6]) || 0,
      totalJaga: Number(rows[i][7]) || 0,
    };
  }
  return map;
}
`;

export const GasExportModal: React.FC<GasExportModalProps> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(CODE_GS);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDownloadGs = () => {
    const blob = new Blob([CODE_GS], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Code.gs';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Ekspor Kode Google Apps Script"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Ekspor Skrip Google Apps Script (Code.gs)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Siap ditempel ke Google Apps Script untuk membaca sheet Perhitungan.xlsx (Read-Only)
              dan menyimpan PDF ke Google Drive.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs text-slate-600">
          <span>
            Target Sheet: DaftarNama · MASTER_PERSONEL · REKAP_JUMLAH_JAGA · SNAPSHOT_SISTEM ·
            UTS / UAS / OSCE / SOCA
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Tersalin' : 'Salin Kode'}
            </button>
            <button
              type="button"
              onClick={handleDownloadGs}
              className="inline-flex items-center gap-1.5 rounded bg-[#0F2D52] px-3 py-1.5 font-medium text-white hover:bg-[#163f73]"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Code.gs
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-950 p-4">
          <pre className="font-mono-tabular text-xs leading-relaxed text-slate-200">{CODE_GS}</pre>
        </div>
      </div>
    </div>
  );
};
