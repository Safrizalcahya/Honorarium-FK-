import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { LecturerHonorRecord, PeriodConfig, SlipSettings } from '../types/honor';
import {
  formatNumber,
  formatRupiah,
  formatTanggalIndonesia,
  sanitizeFilename,
  toTerbilang,
} from './formatters';

function drawUdinusCrest(doc: jsPDF, x: number, y: number, size: number) {
  // Vector emblem representing official institutional seal (Deep Navy + Gold)
  doc.setFillColor(15, 45, 82);
  doc.roundedRect(x, y, size, size, 2.5, 2.5, 'F');

  doc.setDrawColor(217, 167, 46);
  doc.setLineWidth(0.6);
  doc.roundedRect(x + 1.2, y + 1.2, size - 2.4, size - 2.4, 1.8, 1.8, 'S');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.text('UDINUS', x + size / 2, y + size / 2 - 0.8, { align: 'center' });

  doc.setTextColor(245, 200, 75);
  doc.setFontSize(4.8);
  doc.text('SEMARANG', x + size / 2, y + size / 2 + 3.2, { align: 'center' });
}

function drawKopHeader(
  doc: jsPDF,
  universityName: string,
  facultyName: string,
  docTitle: string,
  subTitle: string
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  drawUdinusCrest(doc, 16, 13, 17);

  doc.setTextColor(15, 45, 82);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(universityName.toUpperCase(), 37, 18.5);

  doc.setFontSize(10.5);
  doc.text(facultyName.toUpperCase(), 37, 23.5);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Jl. Imam Bonjol No. 207 Semarang 50131 · Telp. (024) 3517261 · www.dinus.ac.id', 37, 28.2);

  // Double institutional divider
  doc.setDrawColor(15, 45, 82);
  doc.setLineWidth(0.8);
  doc.line(16, 33, pageWidth - 16, 33);
  doc.setLineWidth(0.25);
  doc.line(16, 34.3, pageWidth - 16, 34.3);

  // Document Title
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(docTitle, pageWidth / 2, 42.5, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(subTitle, pageWidth / 2, 47.5, { align: 'center' });
}

export function buildLecturerSlipPdf(
  record: LecturerHonorRecord,
  period: PeriodConfig,
  settings: SlipSettings
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const left = 16;
  const right = pageWidth - 16;
  const contentW = right - left;

  const taxRate = settings.taxRatePercent;
  const honorKotor = record.honorKotor;
  const pajakNominal = Math.round((honorKotor * taxRate) / 100);
  const honorBersih = honorKotor - pajakNominal;
  const terbilangText = toTerbilang(honorBersih);
  const formattedDate = formatTanggalIndonesia(settings.printDate);

  // =========================================================================
  // HALAMAN 1 — SLIP HONOR
  // =========================================================================
  drawKopHeader(
    doc,
    settings.universityName,
    settings.facultyName,
    'SLIP PENERIMAAN HONORARIUM UJIAN',
    `Periode: ${period.label}`
  );

  // Identitas Dosen Box
  let y = 53;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(left, y, contentW, 27, 1.5, 1.5, 'FD');

  doc.setFontSize(8.8);
  const col1LabelX = left + 4;
  const col1ValX = left + 35;
  const col2LabelX = left + 98;
  const col2ValX = left + 129;

  const drawMetaRow = (lx: number, vx: number, rowY: number, label: string, val: string, bold = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(label, lx, rowY);
    doc.text(':', vx - 3, rowY);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(val, vx, rowY, { maxWidth: 62 });
  };

  drawMetaRow(col1LabelX, col1ValX, y + 6.5, 'Nama Penerima', record.nama, true);
  drawMetaRow(col1LabelX, col1ValX, y + 13.5, 'NPP / Kode', record.npp);
  drawMetaRow(
    col1LabelX,
    col1ValX,
    y + 20.5,
    'No. Rekening',
    record.noRekening
      ? `${record.namaBank || settings.bankNameDefault} · ${record.noRekening}`
      : 'Belum Terdaftar (Tunai / Konfirmasi)'
  );

  drawMetaRow(col2LabelX, col2ValX, y + 6.5, 'Periode Ujian', period.type + ' · ' + period.semester);
  drawMetaRow(col2LabelX, col2ValX, y + 13.5, 'Tanggal Cetak', formattedDate);
  drawMetaRow(col2LabelX, col2ValX, y + 20.5, 'No. Slip', `SLIP/${period.id}/${record.npp}`);

  // Rincian Honor Table
  y = 86;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 45, 82);
  doc.text('A. Rincian Komponen Honorarium', left, y);

  y += 3;
  // Table Header
  doc.setFillColor(15, 45, 82);
  doc.rect(left, y, contentW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('No', left + 4, y + 5.3);
  doc.text('Komponen Penugasan', left + 14, y + 5.3);
  doc.text('Volume / Keterangan', left + 96, y + 5.3);
  doc.text('Nominal (Rp)', right - 4, y + 5.3, { align: 'right' });

  y += 8;

  const components: Array<{ label: string; volume: string; amount: number }> = [
    {
      label: 'Honor Panitia Ujian',
      volume: record.honorPanitia > 0 ? '1 Paket Kepanitiaan' : '-',
      amount: record.honorPanitia,
    },
    {
      label: 'Honor Ujian Praktik / OSCE',
      volume:
        record.honorOsce > 0
          ? `${record.rekapJaga.oscePenguji + record.rekapJaga.osceKoordinatorPengawas + record.rekapJaga.osceProbandus} Sesi OSCE`
          : '-',
      amount: record.honorOsce,
    },
    {
      label: 'Honor Pembuatan Soal Ujian',
      volume: record.jumlahSoalKelas > 0 ? `${record.jumlahSoalKelas} Kelas (@Rp25.000)` : '-',
      amount: record.honorSoal,
    },
    {
      label: 'Honor Koreksi Lembar Ujian',
      volume: record.jumlahKoreksiMhs > 0 ? `${formatNumber(record.jumlahKoreksiMhs)} Mahasiswa (@Rp2.000)` : '-',
      amount: record.honorKoreksi,
    },
    {
      label: 'Honor Koordinator Pengawas Ujian',
      volume: record.jumlahKoorPengawas > 0 ? `${record.jumlahKoorPengawas} Kelas (@Rp30.000)` : '-',
      amount: record.honorKoorPengawas,
    },
    {
      label: 'Honor Pengawas Ujian',
      volume: record.jumlahPengawas > 0 ? `${record.jumlahPengawas} Kelas (@Rp20.000)` : '-',
      amount: record.honorPengawas,
    },
  ];

  if (record.honorSoca > 0) {
    components.splice(2, 0, {
      label: 'Honor Ujian SOCA',
      volume: `${record.rekapJaga.socaPenguji || 1} Sesi SOCA`,
      amount: record.honorSoca,
    });
  }

  doc.setFontSize(8.8);
  components.forEach((item, idx) => {
    const rowH = 8;
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(left, y, contentW, rowH, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(left, y + rowH, right, y + rowH);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(String(idx + 1), left + 4, y + 5.4);

    doc.setTextColor(15, 23, 42);
    doc.text(item.label, left + 14, y + 5.4);

    doc.setTextColor(71, 85, 105);
    doc.text(item.volume, left + 96, y + 5.4);

    doc.setFont('helvetica', item.amount > 0 ? 'bold' : 'normal');
    doc.setTextColor(item.amount > 0 ? 15 : 148, item.amount > 0 ? 23 : 163, item.amount > 0 ? 42 : 184);
    doc.text(formatRupiah(item.amount), right - 4, y + 5.4, { align: 'right' });

    y += rowH;
  });

  // Ringkasan Total, Pajak, Honor Bersih
  y += 3;
  const drawSummaryRow = (label: string, value: string, highlight = false, negative = false) => {
    const rowH = highlight ? 10 : 8;
    if (highlight) {
      doc.setFillColor(239, 246, 255);
      doc.setDrawColor(147, 197, 253);
      doc.rect(left, y, contentW, rowH, 'FD');
    } else {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.rect(left, y, contentW, rowH, 'FD');
    }

    doc.setFont('helvetica', highlight ? 'bold' : 'normal');
    doc.setFontSize(highlight ? 10 : 9);
    doc.setTextColor(highlight ? 15 : 51, highlight ? 45 : 65, highlight ? 82 : 85);
    doc.text(label, left + 4, y + (highlight ? 6.5 : 5.4));

    if (negative) {
      doc.setTextColor(180, 83, 9);
    } else if (highlight) {
      doc.setTextColor(15, 45, 82);
    } else {
      doc.setTextColor(15, 23, 42);
    }
    doc.setFont('helvetica', 'bold');
    doc.text(value, right - 4, y + (highlight ? 6.5 : 5.4), { align: 'right' });
    y += rowH;
  };

  drawSummaryRow('Total Honorarium Kotor (Bruto)', formatRupiah(honorKotor));
  drawSummaryRow(`Potongan Pajak PPh (${taxRate}%)`, `- ${formatRupiah(pajakNominal)}`, false, true);
  drawSummaryRow('Total Honorarium Bersih Diterima', formatRupiah(honorBersih), true);

  // Terbilang Box
  y += 5;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  const splitTerbilang = doc.splitTextToSize(`Terbilang: # ${terbilangText} #`, contentW - 8);
  const terbilangH = Math.max(12, splitTerbilang.length * 5 + 6);
  doc.roundedRect(left, y, contentW, terbilangH, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bolditalic');
  doc.setFontSize(9);
  doc.setTextColor(15, 45, 82);
  doc.text(splitTerbilang, left + 4, y + 6.5);

  // Signature Block
  y += terbilangH + 14;
  if (y > 228) y = 228;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);

  // Left Signatory: Penerima
  doc.text('Penerima Honorarium,', left + 8, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(record.nama, left + 8, y + 24, { maxWidth: 72 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text(`NPP: ${record.npp}`, left + 8, y + 29);

  // Right Signatory: Ketua Pelaksana
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`Semarang, ${formattedDate}`, right - 68, y - 5);
  doc.text('Ketua Pelaksana Ujian,', right - 68, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(settings.ketuaPelaksana, right - 68, y + 24, { maxWidth: 68 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Panitia Pelaksana Ujian', right - 68, y + 29);

  // Footer page 1
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.line(left, 280, right, 280);
  doc.text(
    `Dokumen digenerate otomatis oleh Sistem Slip Honor UDINUS · Halaman 1 dari 2 (Slip Honor)`,
    left,
    285
  );
  doc.text(`NPP ${record.npp}`, right, 285, { align: 'right' });

  // =========================================================================
  // HALAMAN 2 — REKAP JUMLAH JAGA
  // =========================================================================
  doc.addPage();

  drawKopHeader(
    doc,
    settings.universityName,
    settings.facultyName,
    'REKAPITULASI JUMLAH JAGA & PENUGASAN',
    `Lampiran Slip Honorarium · Periode ${period.label}`
  );

  let y2 = 53;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(left, y2, contentW, 20, 1.5, 1.5, 'FD');

  doc.setFontSize(8.8);
  drawMetaRow(col1LabelX, col1ValX, y2 + 7, 'Nama Dosen / Staff', record.nama, true);
  drawMetaRow(col1LabelX, col1ValX, y2 + 14, 'NPP / Identitas', record.npp);
  drawMetaRow(col2LabelX, col2ValX, y2 + 7, 'Sumber Data', 'REKAP_JUMLAH_JAGA (Read-Only)');
  drawMetaRow(col2LabelX, col2ValX, y2 + 14, 'Tanggal Cetak', formattedDate);

  y2 = 80;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 45, 82);
  doc.text('B. Rincian Jumlah Penugasan & Pengawasan (Sesuai NPP)', left, y2);

  y2 += 3;
  doc.setFillColor(15, 45, 82);
  doc.rect(left, y2, contentW, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('No', left + 4, y2 + 5.3);
  doc.text('Kategori Penugasan / Jaga Ujian', left + 14, y2 + 5.3);
  doc.text('Satuan', left + 106, y2 + 5.3);
  if (settings.showNominalOnPage2) {
    doc.text('Jumlah', left + 132, y2 + 5.3, { align: 'right' });
    doc.text('Nominal Honor', right - 4, y2 + 5.3, { align: 'right' });
  } else {
    doc.text('Jumlah Penugasan', right - 4, y2 + 5.3, { align: 'right' });
  }

  y2 += 8;

  const rj = record.rekapJaga;
  const tugasRows: Array<{ label: string; unit: string; count: number; nominal?: number }> = [
    {
      label: 'UTS Koordinator Pengawas Ujian',
      unit: 'Kelas / Sesi',
      count: rj.utsKoordinatorPengawas,
      nominal: record.honorKoorPengawas,
    },
    {
      label: 'UTS Pendamping / Pengawas Ujian',
      unit: 'Kelas / Sesi',
      count: rj.utsPendamping,
      nominal: record.honorPengawas,
    },
    {
      label: 'OSCE Koordinator / Pengawas',
      unit: 'Sesi',
      count: rj.osceKoordinatorPengawas,
    },
    {
      label: 'OSCE Penguji',
      unit: 'Sesi',
      count: rj.oscePenguji,
      nominal: record.honorOsce,
    },
    {
      label: 'OSCE Probandus / Pendukung',
      unit: 'Sesi',
      count: rj.osceProbandus,
    },
    {
      label: 'UAS Koordinator Pengawas',
      unit: 'Kelas / Sesi',
      count: rj.uasKoordinatorPengawas,
    },
    {
      label: 'UAS Pendamping / Pengawas',
      unit: 'Kelas / Sesi',
      count: rj.uasPendamping,
    },
    {
      label: 'SOCA Penguji / Pengawas',
      unit: 'Sesi',
      count: rj.socaPenguji,
      nominal: record.honorSoca,
    },
    {
      label: 'Pembuatan Naskah Soal Ujian',
      unit: 'Kelas',
      count: rj.pembuatanSoalKelas,
      nominal: record.honorSoal,
    },
    {
      label: 'Koreksi Lembar Jawaban Ujian',
      unit: 'Mahasiswa',
      count: rj.koreksiMhs,
      nominal: record.honorKoreksi,
    },
  ];

  doc.setFontSize(8.8);
  tugasRows.forEach((row, idx) => {
    const rowH = 8;
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(left, y2, contentW, rowH, 'F');
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(left, y2 + rowH, right, y2 + rowH);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(String(idx + 1), left + 4, y2 + 5.4);

    doc.setTextColor(15, 23, 42);
    doc.text(row.label, left + 14, y2 + 5.4);

    doc.setTextColor(100, 116, 139);
    doc.text(row.unit, left + 106, y2 + 5.4);

    doc.setFont('helvetica', row.count > 0 ? 'bold' : 'normal');
    doc.setTextColor(row.count > 0 ? 15 : 148, row.count > 0 ? 23 : 163, row.count > 0 ? 42 : 184);

    if (settings.showNominalOnPage2) {
      doc.text(formatNumber(row.count), left + 132, y2 + 5.4, { align: 'right' });
      const nomStr = row.nominal !== undefined && row.nominal > 0 ? formatRupiah(row.nominal) : '-';
      doc.text(nomStr, right - 4, y2 + 5.4, { align: 'right' });
    } else {
      doc.text(formatNumber(row.count), right - 4, y2 + 5.4, { align: 'right' });
    }

    y2 += rowH;
  });

  // Total Jumlah Jaga Highlight Row
  y2 += 3;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(147, 197, 253);
  doc.rect(left, y2, contentW, 10, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 45, 82);
  doc.text('TOTAL JUMLAH JAGA / PENGAWASAN SESI', left + 4, y2 + 6.5);
  doc.text(`${formatNumber(rj.totalJumlahJaga)} Sesi`, right - 4, y2 + 6.5, { align: 'right' });

  // Institutional Approval Footer on Page 2
  y2 += 18;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(left, y2, contentW, 16, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Catatan: Data penugasan pada halaman ini diambil secara read-only sesuai NPP pada spreadsheet sumber dan tidak mengubah rumus perhitungan asal.',
    left + 4,
    y2 + 6.2,
    { maxWidth: contentW - 8 }
  );
  doc.text(
    `Disetujui oleh Wakil Dekan (${settings.wakilDekan}) · Diketahui oleh Dekan (${settings.dekan})`,
    left + 4,
    y2 + 12.2,
    { maxWidth: contentW - 8 }
  );

  // Page 2 Signature
  y2 += 28;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text(`Semarang, ${formattedDate}`, right - 68, y2);
  doc.text('Ketua Pelaksana Ujian,', right - 68, y2 + 5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(settings.ketuaPelaksana, right - 68, y2 + 27, { maxWidth: 68 });

  // Footer page 2
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.line(left, 280, right, 280);
  doc.text(
    `Dokumen digenerate otomatis oleh Sistem Slip Honor UDINUS · Halaman 2 dari 2 (Rekap Jumlah Jaga)`,
    left,
    285
  );
  doc.text(`NPP ${record.npp}`, right, 285, { align: 'right' });

  return doc;
}

export function getSlipPdfFilename(record: LecturerHonorRecord, period: PeriodConfig): string {
  return `Slip_Honor_${sanitizeFilename(period.type)}_${sanitizeFilename(record.npp)}_${sanitizeFilename(record.nama)}.pdf`;
}

export function downloadSingleSlipPdf(
  record: LecturerHonorRecord,
  period: PeriodConfig,
  settings: SlipSettings
): string {
  const doc = buildLecturerSlipPdf(record, period, settings);
  const filename = getSlipPdfFilename(record, period);
  doc.save(filename);
  return filename;
}

export async function downloadBatchSlipZip(
  records: LecturerHonorRecord[],
  period: PeriodConfig,
  settings: SlipSettings,
  onProgress?: (done: number, total: number) => void
): Promise<string> {
  if (records.length === 1) {
    return downloadSingleSlipPdf(records[0], period, settings);
  }

  const zip = new JSZip();
  const folder = zip.folder(sanitizeFilename(`Slip_Honor_${period.id}`)) || zip;

  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const doc = buildLecturerSlipPdf(rec, period, settings);
    const pdfBlob = doc.output('blob');
    const filename = getSlipPdfFilename(rec, period);
    folder.file(filename, pdfBlob);
    if (onProgress) onProgress(i + 1, records.length);
    // Yield micro-slice so UI progress updates smoothly
    if (i % 5 === 0) {
      await new Promise((r) => setTimeout(r, 10));
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipFilename = `Batch_${records.length}_Slip_Honor_${sanitizeFilename(period.id)}.zip`;

  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = zipFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return zipFilename;
}
