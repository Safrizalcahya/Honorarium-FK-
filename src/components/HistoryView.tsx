import React from 'react';
import { Download, Trash2, FileArchive, FileText } from 'lucide-react';
import { GenerationHistoryEntry } from '../types/honor';
import { formatDateTimeIndonesia, formatRupiah } from '../utils/formatters';

interface HistoryViewProps {
  history: GenerationHistoryEntry[];
  onRedownload: (entry: GenerationHistoryEntry) => void;
  onClearHistory: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  onRedownload,
  onClearHistory,
}) => {
  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Riwayat Pembuatan Slip Honor</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Log pembuatan slip PDF tersimpan secara lokal untuk pengunduhan ulang yang cepat.
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Trash2 className="h-3.5 w-3.5 text-slate-500" />
            Bersihkan Riwayat
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <FileText className="mx-auto h-8 w-8 text-slate-300" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">Belum ada riwayat generate</h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Pilih satu atau beberapa dosen di Dashboard lalu klik tombol Generate Terpilih atau
            Generate Semua untuk membuat slip PDF dua halaman.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-4 py-3 font-semibold">Waktu Generate</th>
                <th className="px-4 py-3 font-semibold">Periode</th>
                <th className="px-4 py-3 font-semibold">Mode</th>
                <th className="px-4 py-3 text-right font-semibold">Jumlah Slip</th>
                <th className="px-4 py-3 text-right font-semibold">Total Honor Bersih</th>
                <th className="px-4 py-3 font-semibold">Nama Berkas</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {history.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-slate-700">
                    {formatDateTimeIndonesia(entry.timestamp)}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900">{entry.periodLabel}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {entry.mode === 'all'
                      ? 'Semua Dosen'
                      : entry.mode === 'selected'
                      ? 'Dosen Terpilih'
                      : 'Tunggal'}
                  </td>
                  <td className="font-mono-tabular px-4 py-3 text-right font-semibold text-slate-900">
                    {entry.lecturerCount} PDF
                  </td>
                  <td className="font-mono-tabular px-4 py-3 text-right font-semibold text-slate-900">
                    {formatRupiah(entry.totalHonorBersih)}
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-3 text-slate-600" title={entry.fileName}>
                    <span className="inline-flex items-center gap-1.5">
                      {entry.lecturerCount > 1 ? (
                        <FileArchive className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate">{entry.fileName}</span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onRedownload(entry)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Unduh Ulang
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
