import React, { useState } from 'react';
import { Download, FileText, X, ChevronLeft, ChevronRight, CreditCard } from 'lucide-react';
import { LecturerHonorRecord, PeriodConfig, SlipSettings } from '../types/honor';
import {
  formatNumber,
  formatRupiah,
  formatTanggalIndonesia,
  toTerbilang,
} from '../utils/formatters';

interface SlipPreviewModalProps {
  record: LecturerHonorRecord;
  period: PeriodConfig;
  settings: SlipSettings;
  onClose: () => void;
  onDownloadPdf: (record: LecturerHonorRecord) => void;
  onUpdateRekening: (id: string, noRekening: string, namaBank: string) => void;
}

export const SlipPreviewModal: React.FC<SlipPreviewModalProps> = ({
  record,
  period,
  settings,
  onClose,
  onDownloadPdf,
  onUpdateRekening,
}) => {
  const [activePage, setActivePage] = useState<1 | 2>(1);
  const [editingRek, setEditingRek] = useState(false);
  const [rekInput, setRekInput] = useState(record.noRekening);
  const [bankInput, setBankInput] = useState(record.namaBank || settings.bankNameDefault);

  const taxRate = settings.taxRatePercent;
  const honorKotor = record.honorKotor;
  const pajakNominal = Math.round((honorKotor * taxRate) / 100);
  const honorBersih = honorKotor - pajakNominal;
  const terbilangText = toTerbilang(honorBersih);
  const tanggalCetak = formatTanggalIndonesia(settings.printDate);

  const handleSaveRek = () => {
    onUpdateRekening(record.id, rekInput.trim(), bankInput.trim() || settings.bankNameDefault);
    setEditingRek(false);
  };

  const components = [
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
    ...(record.honorSoca > 0
      ? [
          {
            label: 'Honor Ujian SOCA',
            volume: `${record.rekapJaga.socaPenguji || 1} Sesi SOCA`,
            amount: record.honorSoca,
          },
        ]
      : []),
    {
      label: 'Honor Pembuatan Soal Ujian',
      volume: record.jumlahSoalKelas > 0 ? `${record.jumlahSoalKelas} Kelas (@Rp25.000)` : '-',
      amount: record.honorSoal,
    },
    {
      label: 'Honor Koreksi Lembar Ujian',
      volume:
        record.jumlahKoreksiMhs > 0
          ? `${formatNumber(record.jumlahKoreksiMhs)} Mahasiswa (@Rp2.000)`
          : '-',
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

  const rj = record.rekapJaga;
  const rekapRows = [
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Slip Honor Dua Halaman"
    >
      <div className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-slate-100 shadow-2xl">
        {/* Modal Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-slate-900">
              Pratinjau Slip PDF — {record.nama}
            </h2>
            <p className="text-xs text-slate-500">
              NPP {record.npp} · {period.label} · Format A4 (2 Halaman)
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Page Switcher */}
            <div className="flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setActivePage(1)}
                className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  activePage === 1
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Halaman 1 · Slip Honor
              </button>
              <button
                type="button"
                onClick={() => setActivePage(2)}
                className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  activePage === 2
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Halaman 2 · Rekap Jaga
              </button>
            </div>

            <button
              type="button"
              onClick={() => onDownloadPdf(record)}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#0F2D52] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#163f73] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh PDF (2 Hal.)
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              aria-label="Tutup Pratinjau"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Inline Rekening Quick Editor Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <CreditCard className="h-3.5 w-3.5 text-slate-500" />
            <span>Nomor Rekening:</span>
            {editingRek ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={bankInput}
                  onChange={(e) => setBankInput(e.target.value)}
                  placeholder="Nama Bank"
                  className="w-28 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <input
                  type="text"
                  value={rekInput}
                  onChange={(e) => setRekInput(e.target.value)}
                  placeholder="Contoh: 1-021-04589-2"
                  className="font-mono-tabular w-40 rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveRek}
                  className="rounded bg-blue-600 px-2.5 py-1 font-medium text-white hover:bg-blue-700"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setEditingRek(false)}
                  className="rounded px-2 py-1 text-slate-600 hover:bg-slate-200"
                >
                  Batal
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular font-medium text-slate-900">
                  {record.noRekening
                    ? `${record.namaBank || settings.bankNameDefault} · ${record.noRekening}`
                    : 'Belum tersedia pada sumber data'}
                </span>
                <button
                  type="button"
                  onClick={() => setEditingRek(true)}
                  className="font-medium text-blue-600 hover:underline"
                >
                  {record.noRekening ? 'Ubah Rekening' : 'Isi Nomor Rekening'}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-slate-500">
            <button
              type="button"
              disabled={activePage === 1}
              onClick={() => setActivePage(1)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-200 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Hal. 1
            </button>
            <button
              type="button"
              disabled={activePage === 2}
              onClick={() => setActivePage(2)}
              className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-200 disabled:opacity-40"
            >
              Hal. 2 <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable A4 Paper Canvas */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-[760px] border border-slate-300 bg-white p-8 shadow-sm sm:p-10">
            {/* Institutional Header (Kop Surat) */}
            <div className="flex items-start gap-4 border-b-2 border-[#0F2D52] pb-4">
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded border border-[#D9A72E] bg-[#0F2D52] text-center">
                <span className="text-[11px] font-extrabold tracking-tight text-white">UDINUS</span>
                <span className="text-[7px] font-semibold tracking-wider text-[#F5C84B]">
                  SEMARANG
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold tracking-wide text-[#0F2D52] uppercase">
                  {settings.universityName}
                </div>
                <div className="text-xs font-bold tracking-wide text-[#0F2D52] uppercase">
                  {settings.facultyName}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Jl. Imam Bonjol No. 207 Semarang 50131 · Telp. (024) 3517261 · www.dinus.ac.id
                </div>
              </div>
              <div className="hidden text-right sm:block">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <FileText className="h-3.5 w-3.5" />
                  Halaman {activePage} / 2
                </span>
              </div>
            </div>

            {activePage === 1 ? (
              <div className="mt-6">
                <div className="text-center">
                  <h3 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
                    Slip Penerimaan Honorarium Ujian
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">Periode: {period.label}</p>
                </div>

                {/* Lecturer Identity Grid */}
                <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-2 rounded border border-slate-200 bg-slate-50/80 p-4 text-xs sm:grid-cols-2">
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">Nama Penerima</span>
                    <span className="font-semibold text-slate-900">: {record.nama}</span>
                  </div>
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">Periode Ujian</span>
                    <span className="text-slate-800">
                      : {period.type} · {period.semester}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">NPP / Kode</span>
                    <span className="font-mono-tabular text-slate-800">: {record.npp}</span>
                  </div>
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">Tanggal Cetak</span>
                    <span className="text-slate-800">: {tanggalCetak}</span>
                  </div>
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">No. Rekening</span>
                    <span className="font-mono-tabular text-slate-800">
                      :{' '}
                      {record.noRekening
                        ? `${record.namaBank || settings.bankNameDefault} · ${record.noRekening}`
                        : 'Belum Terdaftar'}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">Nomor Slip</span>
                    <span className="font-mono-tabular text-slate-800">
                      : SLIP/{period.id}/{record.npp}
                    </span>
                  </div>
                </div>

                {/* Component Table */}
                <h4 className="mt-6 text-xs font-bold text-[#0F2D52]">
                  A. Rincian Komponen Honorarium
                </h4>
                <div className="mt-2 overflow-hidden rounded border border-slate-200">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0F2D52] text-left text-white">
                        <th className="w-10 px-3 py-2 font-semibold">No</th>
                        <th className="px-3 py-2 font-semibold">Komponen Penugasan</th>
                        <th className="px-3 py-2 font-semibold">Volume / Keterangan</th>
                        <th className="px-3 py-2 text-right font-semibold">Nominal (Rp)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {components.map((item, idx) => (
                        <tr key={item.label} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                          <td className="font-mono-tabular px-3 py-2 text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-2 text-slate-900">{item.label}</td>
                          <td className="px-3 py-2 text-slate-600">{item.volume}</td>
                          <td
                            className={`font-mono-tabular px-3 py-2 text-right ${
                              item.amount > 0 ? 'font-semibold text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {formatRupiah(item.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Summary Box */}
                <div className="mt-3 divide-y divide-slate-200 rounded border border-slate-200 text-xs">
                  <div className="flex items-center justify-between bg-slate-50 px-3 py-2">
                    <span className="text-slate-600">Total Honorarium Kotor (Bruto)</span>
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {formatRupiah(honorKotor)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-slate-50 px-3 py-2">
                    <span className="text-slate-600">Potongan Pajak PPh ({taxRate}%)</span>
                    <span className="font-mono-tabular font-semibold text-amber-700">
                      - {formatRupiah(pajakNominal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-blue-50 px-3 py-2.5">
                    <span className="text-sm font-bold text-[#0F2D52]">
                      Total Honorarium Bersih Diterima
                    </span>
                    <span className="font-mono-tabular text-sm font-bold text-[#0F2D52]">
                      {formatRupiah(honorBersih)}
                    </span>
                  </div>
                </div>

                {/* Terbilang */}
                <div className="mt-3 rounded border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold italic text-[#0F2D52]">
                  Terbilang: # {terbilangText} #
                </div>

                {/* Signatures */}
                <div className="mt-10 grid grid-cols-2 gap-8 px-4 text-xs">
                  <div>
                    <div className="text-slate-600">Penerima Honorarium,</div>
                    <div className="mt-14 font-bold text-slate-900">{record.nama}</div>
                    <div className="font-mono-tabular text-[11px] text-slate-500">
                      NPP: {record.npp}
                    </div>
                  </div>
                  <div className="pl-8 sm:pl-16">
                    <div className="text-slate-600">Semarang, {tanggalCetak}</div>
                    <div className="text-slate-600">Ketua Pelaksana Ujian,</div>
                    <div className="mt-14 font-bold text-slate-900">{settings.ketuaPelaksana}</div>
                    <div className="text-[11px] text-slate-500">Panitia Pelaksana Ujian</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <div className="text-center">
                  <h3 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
                    Rekapitulasi Jumlah Jaga &amp; Penugasan
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Lampiran Slip Honorarium · Periode {period.label}
                  </p>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-2 rounded border border-slate-200 bg-slate-50/80 p-4 text-xs sm:grid-cols-2">
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">Nama Dosen</span>
                    <span className="font-semibold text-slate-900">: {record.nama}</span>
                  </div>
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">Sumber Data</span>
                    <span className="text-slate-800">: REKAP_JUMLAH_JAGA</span>
                  </div>
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">NPP / Identitas</span>
                    <span className="font-mono-tabular text-slate-800">: {record.npp}</span>
                  </div>
                  <div className="flex justify-between gap-2 sm:justify-start">
                    <span className="w-28 shrink-0 text-slate-500">Tanggal Cetak</span>
                    <span className="text-slate-800">: {tanggalCetak}</span>
                  </div>
                </div>

                <h4 className="mt-6 text-xs font-bold text-[#0F2D52]">
                  B. Rincian Jumlah Penugasan &amp; Pengawasan (Sesuai NPP)
                </h4>
                <div className="mt-2 overflow-hidden rounded border border-slate-200">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0F2D52] text-left text-white">
                        <th className="w-10 px-3 py-2 font-semibold">No</th>
                        <th className="px-3 py-2 font-semibold">Kategori Penugasan</th>
                        <th className="px-3 py-2 font-semibold">Satuan</th>
                        <th className="px-3 py-2 text-right font-semibold">Jumlah</th>
                        {settings.showNominalOnPage2 && (
                          <th className="px-3 py-2 text-right font-semibold">Nominal Honor</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {rekapRows.map((row, idx) => (
                        <tr key={row.label} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                          <td className="font-mono-tabular px-3 py-2 text-slate-500">{idx + 1}</td>
                          <td className="px-3 py-2 text-slate-900">{row.label}</td>
                          <td className="px-3 py-2 text-slate-500">{row.unit}</td>
                          <td
                            className={`font-mono-tabular px-3 py-2 text-right ${
                              row.count > 0 ? 'font-semibold text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {formatNumber(row.count)}
                          </td>
                          {settings.showNominalOnPage2 && (
                            <td className="font-mono-tabular px-3 py-2 text-right text-slate-700">
                              {row.nominal && row.nominal > 0 ? formatRupiah(row.nominal) : '-'}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 flex items-center justify-between rounded border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm font-bold text-[#0F2D52]">
                  <span>TOTAL JUMLAH JAGA / PENGAWASAN SESI</span>
                  <span className="font-mono-tabular">{formatNumber(rj.totalJumlahJaga)} Sesi</span>
                </div>

                <div className="mt-4 rounded border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
                  <div>
                    Catatan: Data penugasan diambil secara read-only sesuai NPP pada spreadsheet
                    sumber dan tidak mengubah perhitungan asal.
                  </div>
                  <div className="mt-1">
                    Menyetujui: {settings.wakilDekan} (Wakil Dekan) · Mengetahui: {settings.dekan}{' '}
                    (Dekan)
                  </div>
                </div>
              </div>
            )}

            {/* Page Footer */}
            <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-400">
              <span>
                Sistem Slip Honor Otomatis UDINUS · Halaman {activePage} dari 2
              </span>
              <span className="font-mono-tabular">NPP {record.npp}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
