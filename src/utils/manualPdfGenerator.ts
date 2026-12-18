import { jsPDF } from 'jspdf';

function drawManualHeader(doc: jsPDF, pageNum: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const left = 16;
  const right = pageWidth - 16;

  // Emblem
  doc.setFillColor(15, 45, 82);
  doc.roundedRect(left, 12, 14, 14, 2, 2, 'F');
  doc.setDrawColor(217, 167, 46);
  doc.setLineWidth(0.5);
  doc.roundedRect(left + 1, 13, 12, 12, 1.4, 1.4, 'S');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.text('UDINUS', left + 7, 19, { align: 'center' });
  doc.setTextColor(245, 200, 75);
  doc.setFontSize(4.2);
  doc.text('SEMARANG', left + 7, 22.3, { align: 'center' });

  doc.setTextColor(15, 45, 82);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('BUKU PANDUAN PENGGUNAAN APLIKASI', 34, 17.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Sistem Slip Honor Otomatis · Universitas Dian Nuswantoro',
    34,
    22.5
  );

  doc.setDrawColor(15, 45, 82);
  doc.setLineWidth(0.6);
  doc.line(left, 29, right, 29);

  // Page footer
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(left, 281, right, 281);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'Panduan Resmi Admin · Sistem Slip Honor Otomatis UDINUS (Mode Read-Only)',
    left,
    286
  );
  doc.text(`Halaman ${pageNum}`, right, 286, { align: 'right' });
}

export function downloadUserManualPdf(): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const left = 16;
  const right = pageWidth - 16;
  const contentW = right - left;

  let pageNum = 1;
  drawManualHeader(doc, pageNum);
  let y = 37;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > 272) {
      doc.addPage();
      pageNum += 1;
      drawManualHeader(doc, pageNum);
      y = 37;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setFillColor(239, 246, 255);
    doc.setDrawColor(191, 219, 254);
    doc.roundedRect(left, y, contentW, 8, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 45, 82);
    doc.text(title, left + 3.5, y + 5.5);
    y += 12;
  };

  const addSubTitle = (title: string) => {
    ensureSpace(9);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(15, 23, 42);
    doc.text(title, left, y);
    y += 5.5;
  };

  const addParagraph = (text: string, indent = 0) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, contentW - indent);
    ensureSpace(lines.length * 4.6 + 2);
    doc.text(lines, left + indent, y);
    y += lines.length * 4.6 + 2;
  };

  const addBullet = (lead: string, text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    const fullText = lead ? `${lead}: ${text}` : text;
    const lines = doc.splitTextToSize(fullText, contentW - 6);
    ensureSpace(lines.length * 4.6 + 1.5);

    doc.setFillColor(15, 45, 82);
    doc.circle(left + 2, y - 1.2, 0.7, 'F');

    doc.setTextColor(30, 41, 59);
    doc.text(lines, left + 5.5, y);
    y += lines.length * 4.6 + 1.5;
  };

  // Title Banner
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('Panduan Operasional Admin Slip Honorarium', left, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text('Alamat Web Aplikasi: https://safrizalcahya.github.io/Honorarium-FK-/', left, y);
  y += 8;

  // BAB 1
  addSectionTitle('1. Gambaran Umum & Prinsip Kerja Sistem');
  addParagraph(
    'Aplikasi Sistem Slip Honor Otomatis digunakan oleh bagian administrasi untuk membuat slip penerimaan honorarium ujian dosen dan tenaga kependidikan secara massal maupun satuan tanpa mengetik manual satu per satu.'
  );
  addBullet(
    'Mode Baca Read-Only',
    'Sistem hanya membaca data dari file Excel (.xlsx/.xls) atau CSV tanpa pernah mengubah rumus maupun isi file sumber.'
  );
  addBullet(
    'Format Output PDF 2 Halaman',
    'Setiap penerima memperoleh 1 file PDF berisi Halaman 1 (Slip Honor + Pajak + Terbilang Otomatis) dan Halaman 2 (Rekap Jumlah Jaga sesuai NPP).'
  );
  y += 2;

  // BAB 2
  addSectionTitle('2. Mengenal Menu Navigasi Utama');
  addBullet('Dashboard', 'Halaman daftar seluruh dosen, filter periode, pencarian, checklist, dan tombol generate PDF.');
  addBullet('Pratinjau Slip', 'Membuka tampilan pratinjau A4 2 halaman sebelum file PDF diunduh.');
  addBullet('Riwayat', 'Menampilkan log riwayat generate slip yang tersimpan di browser beserta tombol Unduh Ulang.');
  addBullet('Skrip GAS', 'Menyediakan kode Google Apps Script (Code.gs) siap pakai untuk integrasi Google Sheets & Google Drive.');
  addBullet('Impor Spreadsheet', 'Tombol di pojok kanan atas untuk memuat file Perhitungan.xlsx atau CSV periode baru.');
  y += 2;

  // BAB 3
  addSectionTitle('3. Langkah Penggunaan Harian');

  addSubTitle('A. Mengimpor Data Spreadsheet Baru (Opsional)');
  addParagraph(
    'Data UTS Gasal 2026/2027 dan OSCE sudah termuat otomatis. Untuk memuat periode lain (misalnya UAS atau SOCA):',
    0
  );
  addBullet('Langkah 1', 'Klik tombol Impor Spreadsheet di pojok kanan atas.');
  addBullet(
    'Langkah 2',
    'Pilih file .xlsx, .xls, atau .csv (mendukung sheet DaftarNama, MASTER_PERSONEL, REKAP_JUMLAH_JAGA, SNAPSHOT_SISTEM, UTS, UAS, OSCE, dan SOCA).'
  );

  addSubTitle('B. Mengatur Periode, Pejabat, Tanggal Cetak & Pajak');
  addBullet('Langkah 1', 'Pilih periode ujian pada dropdown Periode Ujian.');
  addBullet(
    'Langkah 2',
    'Klik tombol Pengaturan di samping kolom pencarian untuk mengatur Nama Fakultas, Tanggal Cetak Slip, Tarif Pajak PPh (default 5%), Ketua Pelaksana, Wakil Dekan, Dekan, serta opsi tampilan nominal pada Halaman 2.'
  );
  addBullet('Langkah 3', 'Klik Simpan Pengaturan.');

  addSubTitle('C. Mencari Dosen & Mengisi Nomor Rekening');
  addBullet(
    'Pencarian Cepat',
    'Gunakan dropdown Pilih Cepat Nama Dosen atau ketik nama/NPP pada kolom Cari Nama atau NPP, lalu saring status (Semua Status / Belum Generate / Sudah Generate).'
  );
  addBullet(
    'Isi Nomor Rekening',
    'Jika kolom No. Rekening masih bertuliskan "Belum terisi", klik teks tersebut atau klik Pratinjau lalu pilih Isi Nomor Rekening. Data tersimpan otomatis sesuai NPP.'
  );

  addSubTitle('D. Generate & Unduh Slip PDF (Satuan atau Massal)');
  addBullet('Unduh 1 Dosen', 'Klik tombol PDF langsung pada baris dosen, atau buka Pratinjau lalu klik Unduh PDF (2 Hal.).');
  addBullet(
    'Unduh Beberapa Dosen',
    'Centang checkbox dosen yang diinginkan (gunakan Pilih Semua / Batalkan Pilihan untuk mengatur cepat), lalu klik Generate Terpilih (X).'
  );
  addBullet(
    'Unduh Semua Dosen',
    'Klik Generate Semua (X) untuk memproses seluruh daftar dosen pada periode aktif sekaligus.'
  );
  addParagraph(
    'Catatan: Jika jumlah dosen yang dipilih lebih dari 1 orang, sistem otomatis menghasilkan file PDF 2 halaman terpisah untuk setiap dosen dan mengemasnya dalam 1 berkas .zip siap ekstrak.',
    2
  );
  y += 2;

  // BAB 4
  addSectionTitle('4. Riwayat Pembuatan Slip & Pengunduhan Ulang');
  addBullet('Cek Log', 'Buka menu Riwayat pada bar atas untuk melihat waktu generate, periode, jumlah berkas, dan total honor bersih.');
  addBullet('Unduh Ulang', 'Klik Unduh Ulang pada baris riwayat apabila ingin mengunduh ulang paket PDF yang sama.');
  addBullet('Bersihkan Log', 'Klik Bersihkan Riwayat jika ingin menghapus catatan riwayat lokal.');
  y += 2;

  // BAB 5
  addSectionTitle('5. Catatan Teknis & Pemecahan Masalah');
  addBullet(
    'Penyimpanan Lokal',
    'Pengaturan pejabat, isian nomor rekening manual, dan riwayat tersimpan di browser perangkat Anda (localStorage). Hindari menghapus site data browser jika ingin menyimpan catatan tersebut.'
  );
  addBullet(
    'Terbilang Otomatis',
    'Sistem menghitung kalimat Terbilang Rupiah hingga Triliunan secara otomatis sehingga tidak muncul galat "Diluar Batas".'
  );
  addBullet(
    'Integrasi Google Drive (Opsional)',
    'Jika ingin menyimpan PDF langsung ke folder Google Drive melalui Google Apps Script, buka menu Skrip GAS, klik Unduh Code.gs, lalu tempelkan ke script.google.com dan isi ID Spreadsheet serta ID Folder Drive.'
  );

  const fileName = 'Buku_Panduan_Sistem_Slip_Honor_UDINUS.pdf';
  doc.save(fileName);
  return fileName;
}
