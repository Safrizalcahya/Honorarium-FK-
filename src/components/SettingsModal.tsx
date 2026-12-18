import React, { useState } from 'react';
import { X } from 'lucide-react';
import { SlipSettings } from '../types/honor';

interface SettingsModalProps {
  settings: SlipSettings;
  onSave: (next: SlipSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onSave, onClose }) => {
  const [form, setForm] = useState<SlipSettings>(settings);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan Generate Slip Honor"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Pengaturan Pejabat, Pajak &amp; Template PDF
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Menyesuaikan informasi identitas fakultas, tanggal cetak, penanda tangan, dan tarif pajak.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup Pengaturan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Fakultas / Unit
              </label>
              <input
                type="text"
                required
                value={form.facultyName}
                onChange={(e) => setForm({ ...form, facultyName: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tanggal Cetak Slip
              </label>
              <input
                type="date"
                required
                value={form.printDate}
                onChange={(e) => setForm({ ...form, printDate: e.target.value })}
                className="font-mono-tabular w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Tarif Pajak PPh (%)
              </label>
              <input
                type="number"
                min={0}
                max={30}
                step={0.5}
                required
                value={form.taxRatePercent}
                onChange={(e) =>
                  setForm({ ...form, taxRatePercent: Math.max(0, Number(e.target.value)) })
                }
                className="font-mono-tabular w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Nama Ketua Pelaksana (Penanda Tangan Halaman 1 &amp; 2)
              </label>
              <input
                type="text"
                required
                value={form.ketuaPelaksana}
                onChange={(e) => setForm({ ...form, ketuaPelaksana: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Wakil Dekan (Menyetujui)
              </label>
              <input
                type="text"
                value={form.wakilDekan}
                onChange={(e) => setForm({ ...form, wakilDekan: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Dekan (Mengetahui)
              </label>
              <input
                type="text"
                value={form.dekan}
                onChange={(e) => setForm({ ...form, dekan: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-3">
            <input
              type="checkbox"
              checked={form.showNominalOnPage2}
              onChange={(e) => setForm({ ...form, showNominalOnPage2: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#0F2D52] focus:ring-blue-600"
            />
            <span className="text-xs leading-relaxed text-slate-700">
              <strong className="block font-semibold text-slate-900">
                Tampilkan Nominal Honor di Halaman 2 (Rekap Jumlah Jaga)
              </strong>
              Jika dicentang, Halaman 2 menampilkan jumlah sesi sekaligus nominal honor per jenis
              penugasan.
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#0F2D52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163f73]"
            >
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
