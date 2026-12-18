import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  Eye,
  FileSpreadsheet,
  Search,
  Settings,
  Square,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronDown,
  FileCheck2,
  BookOpen,
} from 'lucide-react';
import {
  GenerationHistoryEntry,
  LecturerHonorRecord,
  PeriodConfig,
  SlipSettings,
} from './types/honor';
import { DEFAULT_PERIODS, loadInitialDataset } from './data/defaultDataset';
import { parseSpreadsheetFile } from './utils/excelParser';
import { formatRupiah, toTerbilang } from './utils/formatters';
import { downloadBatchSlipZip, downloadSingleSlipPdf } from './utils/pdfGenerator';
import { downloadUserManualPdf } from './utils/manualPdfGenerator';
import { SlipPreviewModal } from './components/SlipPreviewModal';
import { GasExportModal } from './components/GasExportModal';
import { SettingsModal } from './components/SettingsModal';
import { HistoryView } from './components/HistoryView';

type ActiveTab = 'dashboard' | 'history';
type StatusFilter = 'all' | 'Belum Generate' | 'Sudah Generate';

const STORAGE_HISTORY_KEY = 'udinus_slip_honor_history_v1';
const STORAGE_SETTINGS_KEY = 'udinus_slip_honor_settings_v1';
const STORAGE_REKENING_KEY = 'udinus_slip_honor_rekening_v1';

const DEFAULT_SETTINGS: SlipSettings = {
  facultyName: 'Fakultas Ilmu Komputer / Fakultas Kedokteran',
  universityName: 'Universitas Dian Nuswantoro',
  printDate: new Date().toISOString().slice(0, 10),
  ketuaPelaksana: 'Sukma Ayu Septianingrum, M.Kom.',
  wakilDekan: 'Dr. Eni Mahawati, M.Kes',
  dekan: 'Dr. dr. Setyo Trisnadi, Sp.KF., S.H., M.H.',
  taxRatePercent: 5,
  showNominalOnPage2: false,
  bankNameDefault: 'Bank Jateng',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [periods, setPeriods] = useState<PeriodConfig[]>(DEFAULT_PERIODS);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('UTS-20261');
  const [recordsByPeriod, setRecordsByPeriod] = useState<Record<string, LecturerHonorRecord[]>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters & search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dropdownLecturerNpp, setDropdownLecturerNpp] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Settings & History
  const [settings, setSettings] = useState<SlipSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });

  const [history, setHistory] = useState<GenerationHistoryEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_HISTORY_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [savedRekeningMap, setSavedRekeningMap] = useState<
    Record<string, { noRekening: string; namaBank: string }>
  >(() => {
    try {
      const saved = localStorage.getItem(STORAGE_REKENING_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {};
  });

  // Modals & notifications
  const [previewRecord, setPreviewRecord] = useState<LecturerHonorRecord | null>(null);
  const [showGasModal, setShowGasModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showNotice = (type: 'success' | 'info' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 5500);
  };

  // Load initial real dataset
  useEffect(() => {
    let mounted = true;
    loadInitialDataset()
      .then(({ periods: initPeriods, recordsByPeriod: initRecords }) => {
        if (!mounted) return;
        setPeriods(initPeriods);
        setRecordsByPeriod(initRecords);
        setIsLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist settings, history, rekening
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REKENING_KEY, JSON.stringify(savedRekeningMap));
    } catch {
      // ignore
    }
  }, [savedRekeningMap]);

  const currentPeriod = useMemo(
    () => periods.find((p) => p.id === selectedPeriodId) || periods[0],
    [periods, selectedPeriodId]
  );

  // Apply dynamic tax rate and saved rekening overrides without mutating base amounts
  const periodRecords = useMemo(() => {
    const rawList = recordsByPeriod[selectedPeriodId] || [];
    return rawList.map((rec) => {
      const overrideRek = savedRekeningMap[rec.npp];
      const pajakNominal = Math.round((rec.honorKotor * settings.taxRatePercent) / 100);
      const honorBersih = rec.honorKotor - pajakNominal;
      return {
        ...rec,
        noRekening: overrideRek?.noRekening ?? rec.noRekening,
        namaBank: overrideRek?.namaBank ?? rec.namaBank,
        pajakPersen: settings.taxRatePercent,
        pajakNominal,
        honorBersih,
        terbilang: toTerbilang(honorBersih),
      };
    });
  }, [recordsByPeriod, selectedPeriodId, savedRekeningMap, settings.taxRatePercent]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodRecords.filter((rec) => {
      if (dropdownLecturerNpp && rec.npp !== dropdownLecturerNpp) return false;
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (q) {
        const matchName = rec.nama.toLowerCase().includes(q);
        const matchNpp = rec.npp.toLowerCase().includes(q);
        if (!matchName && !matchNpp) return false;
      }
      return true;
    });
  }, [periodRecords, dropdownLecturerNpp, statusFilter, searchQuery]);

  // Period-level KPI aggregates
  const kpiStats = useMemo(() => {
    const totalKotor = periodRecords.reduce((acc, r) => acc + r.honorKotor, 0);
    const totalPajak = periodRecords.reduce((acc, r) => acc + r.pajakNominal, 0);
    const totalBersih = periodRecords.reduce((acc, r) => acc + r.honorBersih, 0);
    const generatedCount = periodRecords.filter((r) => r.status === 'Sudah Generate').length;
    return {
      totalDosen: periodRecords.length,
      generatedCount,
      totalKotor,
      totalPajak,
      totalBersih,
    };
  }, [periodRecords]);

  const selectedRecords = useMemo(
    () => periodRecords.filter((r) => selectedIds.has(r.id)),
    [periodRecords, selectedIds]
  );

  const selectedTotalBersih = useMemo(
    () => selectedRecords.reduce((acc, r) => acc + r.honorBersih, 0),
    [selectedRecords]
  );

  const allFilteredSelected =
    filteredRecords.length > 0 && filteredRecords.every((r) => selectedIds.has(r.id));

  // Handlers
  const handlePeriodChange = (nextId: string) => {
    setSelectedPeriodId(nextId);
    setSelectedIds(new Set());
    setDropdownLecturerNpp('');
    setSearchQuery('');
    const nextPeriod = periods.find((p) => p.id === nextId);
    if (nextPeriod) {
      setSettings((prev) => ({
        ...prev,
        ketuaPelaksana: nextPeriod.signatoryKetua || prev.ketuaPelaksana,
        wakilDekan: nextPeriod.signatoryWadek || prev.wakilDekan,
        dekan: nextPeriod.signatoryDekan || prev.dekan,
      }));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      filteredRecords.forEach((r) => next.add(r.id));
      return next;
    });
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  const handleHeaderCheckboxToggle = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredRecords.forEach((r) => next.delete(r.id));
        return next;
      });
    } else {
      handleSelectAll();
    }
  };

  const markGeneratedAndLog = (
    targets: LecturerHonorRecord[],
    mode: 'single' | 'selected' | 'all',
    fileName: string
  ) => {
    const nowIso = new Date().toISOString();
    const targetIdSet = new Set(targets.map((t) => t.id));

    setRecordsByPeriod((prev) => {
      const list = prev[selectedPeriodId] || [];
      return {
        ...prev,
        [selectedPeriodId]: list.map((item) =>
          targetIdSet.has(item.id)
            ? { ...item, status: 'Sudah Generate', lastGeneratedAt: nowIso }
            : item
        ),
      };
    });

    const totalBersih = targets.reduce((sum, t) => sum + t.honorBersih, 0);
    const entry: GenerationHistoryEntry = {
      id: `HIST-${Date.now()}`,
      timestamp: nowIso,
      periodId: currentPeriod.id,
      periodLabel: currentPeriod.label,
      facultyName: settings.facultyName,
      lecturerCount: targets.length,
      lecturerNames: targets.map((t) => t.nama),
      lecturerIds: targets.map((t) => t.id),
      totalHonorBersih: totalBersih,
      mode,
      fileName,
    };

    setHistory((prev) => [entry, ...prev].slice(0, 100));
  };

  const handleGenerateSingle = (record: LecturerHonorRecord) => {
    const fileName = downloadSingleSlipPdf(record, currentPeriod, settings);
    markGeneratedAndLog([record], 'single', fileName);
    showNotice('success', `Slip PDF 2 halaman untuk ${record.nama} berhasil diunduh.`);
  };

  const handleGenerateBatch = async (
    targets: LecturerHonorRecord[],
    mode: 'selected' | 'all'
  ) => {
    if (targets.length === 0) {
      showNotice('info', 'Pilih minimal satu dosen terlebih dahulu untuk generate PDF.');
      return;
    }

    try {
      setBatchProgress({ done: 0, total: targets.length });
      const fileName = await downloadBatchSlipZip(
        targets,
        currentPeriod,
        settings,
        (done, total) => setBatchProgress({ done, total })
      );
      markGeneratedAndLog(targets, mode, fileName);
      showNotice(
        'success',
        `${targets.length} file PDF (2 halaman/dosen) berhasil digenerate dan diunduh (${fileName}).`
      );
    } catch {
      showNotice('error', 'Terjadi kendala saat membuat berkas PDF. Silakan coba kembali.');
    } finally {
      setBatchProgress(null);
    }
  };

  const handleDownloadReadyPdfs = async () => {
    const targets =
      selectedRecords.length > 0
        ? selectedRecords
        : periodRecords.filter((r) => r.status === 'Sudah Generate');

    if (targets.length === 0) {
      showNotice(
        'info',
        'Pilih dosen dengan checklist atau jalankan Generate terlebih dahulu untuk mengunduh PDF.'
      );
      return;
    }

    await handleGenerateBatch(targets, selectedRecords.length > 0 ? 'selected' : 'all');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    try {
      const result = await parseSpreadsheetFile(file, settings.taxRatePercent);
      if (result.periodsAdded.length === 0) {
        showNotice('error', result.summaryNote);
        return;
      }

      setPeriods((prev) => {
        const next = [...prev];
        for (const added of result.periodsAdded) {
          const existingIdx = next.findIndex((p) => p.id === added.id);
          if (existingIdx !== -1) next[existingIdx] = added;
          else next.unshift(added);
        }
        return next;
      });

      setRecordsByPeriod((prev) => ({
        ...prev,
        ...result.recordsByPeriod,
      }));

      const firstNewPeriod = result.periodsAdded[0];
      setSelectedPeriodId(firstNewPeriod.id);
      setSelectedIds(new Set());
      setActiveTab('dashboard');
      showNotice('success', result.summaryNote);
    } catch {
      showNotice(
        'error',
        'Gagal membaca file spreadsheet. Pastikan format file adalah .xlsx, .xls, atau .csv.'
      );
    }
  };

  const handleUpdateRekening = (id: string, noRekening: string, namaBank: string) => {
    const target = periodRecords.find((r) => r.id === id);
    if (!target) return;

    setSavedRekeningMap((prev) => ({
      ...prev,
      [target.npp]: { noRekening, namaBank },
    }));

    if (previewRecord && previewRecord.id === id) {
      setPreviewRecord({ ...previewRecord, noRekening, namaBank });
    }
    showNotice('success', `Nomor rekening untuk ${target.nama} berhasil diperbarui.`);
  };

  const handleRedownloadHistory = async (entry: GenerationHistoryEntry) => {
    const list = recordsByPeriod[entry.periodId] || [];
    const periodObj = periods.find((p) => p.id === entry.periodId) || currentPeriod;
    const idSet = new Set(entry.lecturerIds);
    const targets = list
      .filter((r) => idSet.has(r.id))
      .map((rec) => {
        const overrideRek = savedRekeningMap[rec.npp];
        const pajakNominal = Math.round((rec.honorKotor * settings.taxRatePercent) / 100);
        const honorBersih = rec.honorKotor - pajakNominal;
        return {
          ...rec,
          noRekening: overrideRek?.noRekening ?? rec.noRekening,
          namaBank: overrideRek?.namaBank ?? rec.namaBank,
          pajakPersen: settings.taxRatePercent,
          pajakNominal,
          honorBersih,
          terbilang: toTerbilang(honorBersih),
        };
      });

    if (targets.length === 0) {
      showNotice('error', 'Data periode untuk riwayat ini belum dimuat pada sesi aktif.');
      return;
    }

    setBatchProgress({ done: 0, total: targets.length });
    try {
      await downloadBatchSlipZip(targets, periodObj, settings, (done, total) =>
        setBatchProgress({ done, total })
      );
      showNotice('success', `Berhasil mengunduh ulang ${targets.length} slip PDF.`);
    } finally {
      setBatchProgress(null);
    }
  };

  const handleOpenFirstPreview = () => {
    const target = selectedRecords[0] || filteredRecords[0] || periodRecords[0];
    if (!target) {
      showNotice('info', 'Belum ada data dosen pada periode ini untuk dipratinjau.');
      return;
    }
    setPreviewRecord(target);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Hidden Read-Only Spreadsheet Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileImport}
        className="hidden"
      />

      {/* TOP BAR CONTRACT: 3 Zones (Wordmark — 4 Single-line Nav Links — 1 Primary Action) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('dashboard');
            }}
            className="font-display shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-[#0F2D52]"
          >
            Sistem Slip Honor UDINUS
          </a>

          {/* Zone 2: 4 Single-Line Text Navigation Links */}
          <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors ${
                activeTab === 'dashboard'
                  ? 'border-[#0F2D52] text-[#0F2D52]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={handleOpenFirstPreview}
              className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 text-slate-600 transition-colors hover:text-slate-900"
            >
              Pratinjau Slip
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors ${
                activeTab === 'history'
                  ? 'border-[#0F2D52] text-[#0F2D52]'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Riwayat
            </button>
            <button
              type="button"
              onClick={() => setShowGasModal(true)}
              className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 text-slate-600 transition-colors hover:text-slate-900"
            >
              Skrip GAS
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#0F2D52] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#163f73] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Impor Spreadsheet
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6">
        {/* Contextual Header & Read-Only Metadata */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Universitas Dian Nuswantoro</span>
              <span aria-hidden="true">·</span>
              <span>{settings.facultyName}</span>
              <span aria-hidden="true">·</span>
              <span>Mode Baca Read-Only</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {activeTab === 'dashboard'
                ? 'Generator Slip Honorarium & Rekap Jaga'
                : 'Riwayat Pembuatan Slip Honor'}
            </h1>
          </div>

          {/* Mobile Quick Nav */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                activeTab === 'dashboard'
                  ? 'bg-[#0F2D52] text-white'
                  : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                activeTab === 'history'
                  ? 'bg-[#0F2D52] text-white'
                  : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              Riwayat
            </button>
            <button
              type="button"
              onClick={() => setShowGasModal(true)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Skrip GAS
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="hidden sm:inline">Sumber: {currentPeriod.sourceSheet}</span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline">Ketua Pelaksana: {settings.ketuaPelaksana}</span>
            <button
              type="button"
              onClick={() => {
                const name = downloadUserManualPdf();
                showNotice('success', `Buku panduan penggunaan (${name}) berhasil diunduh.`);
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#0F2D52]" />
              Panduan PDF
            </button>
          </div>
        </div>

        {/* Inline Toast Notification */}
        {notice && (
          <div
            role="status"
            className={`mb-5 flex items-center justify-between gap-3 rounded-md border px-4 py-3 text-xs font-medium ${
              notice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : notice.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-blue-200 bg-blue-50 text-blue-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {notice.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs underline opacity-80 hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        )}

        {activeTab === 'history' ? (
          <HistoryView
            history={history}
            onRedownload={handleRedownloadHistory}
            onClearHistory={() => {
              setHistory([]);
              showNotice('info', 'Riwayat pembuatan slip telah dibersihkan.');
            }}
          />
        ) : (
          <>
            {/* 4-Column Flat KPI Summary Strip */}
            <div className="mb-6 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
              <div className="bg-white px-5 py-4">
                <div className="text-xs font-medium text-slate-500">Total Penerima Periode</div>
                <div className="font-mono-tabular mt-1.5 text-xl font-bold text-slate-900">
                  {kpiStats.totalDosen} Dosen / Tendik
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  {kpiStats.generatedCount} sudah digenerate
                </div>
              </div>

              <div className="bg-white px-5 py-4">
                <div className="text-xs font-medium text-slate-500">Total Honor Kotor</div>
                <div className="font-mono-tabular mt-1.5 text-xl font-bold text-slate-900">
                  {formatRupiah(kpiStats.totalKotor)}
                </div>
                <div className="mt-1 text-xs text-slate-500">Akumulasi komponen ujian</div>
              </div>

              <div className="bg-white px-5 py-4">
                <div className="text-xs font-medium text-slate-500">
                  Potongan Pajak ({settings.taxRatePercent}%)
                </div>
                <div className="font-mono-tabular mt-1.5 text-xl font-bold text-amber-700">
                  {formatRupiah(kpiStats.totalPajak)}
                </div>
                <div className="mt-1 text-xs text-slate-500">Tarif PPh aktif {settings.taxRatePercent}%</div>
              </div>

              <div className="bg-white px-5 py-4">
                <div className="text-xs font-medium text-slate-500">Total Honor Bersih</div>
                <div className="font-mono-tabular mt-1.5 text-xl font-bold text-[#0F2D52]">
                  {formatRupiah(kpiStats.totalBersih)}
                </div>
                <div className="mt-1 text-xs text-slate-500">Siap ditransfer / dicetak</div>
              </div>
            </div>

            {/* Filter & Workspace Control Bar */}
            <section className="rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 p-4 sm:px-5">
                <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                  {/* 1. Dropdown Pemilihan Periode */}
                  <div className="md:col-span-4">
                    <label
                      htmlFor="period-select"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Periode Ujian
                    </label>
                    <div className="relative">
                      <select
                        id="period-select"
                        value={selectedPeriodId}
                        onChange={(e) => handlePeriodChange(e.target.value)}
                        className="w-full appearance-none rounded-md border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                      >
                        {periods.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>

                  {/* 2. Dropdown Pencarian Nama Dosen */}
                  <div className="md:col-span-4">
                    <label
                      htmlFor="lecturer-dropdown"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Pilih Cepat Nama Dosen
                    </label>
                    <div className="relative">
                      <select
                        id="lecturer-dropdown"
                        value={dropdownLecturerNpp}
                        onChange={(e) => setDropdownLecturerNpp(e.target.value)}
                        className="w-full appearance-none rounded-md border border-slate-300 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      >
                        <option value="">Semua Dosen ({periodRecords.length})</option>
                        {periodRecords.map((rec) => (
                          <option key={rec.id} value={rec.npp}>
                            {rec.nama} ({rec.npp})
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>

                  {/* Live Text Search + Settings Trigger */}
                  <div className="md:col-span-4">
                    <label
                      htmlFor="lecturer-search"
                      className="mb-1 block text-xs font-medium text-slate-600"
                    >
                      Cari Nama atau NPP
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="lecturer-search"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Ketik nama dosen atau NPP..."
                          className="w-full rounded-md border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSettingsModal(true)}
                        title="Pengaturan Tanggal, Pejabat & Pajak"
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        <Settings className="h-4 w-4 text-slate-500" />
                        <span className="hidden sm:inline">Pengaturan</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Batch Action & Selection Controls Row */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      disabled={filteredRecords.length === 0}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
                    >
                      <CheckSquare className="h-3.5 w-3.5 text-[#0F2D52]" />
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAll}
                      disabled={selectedIds.size === 0}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Square className="h-3.5 w-3.5 text-slate-400" />
                      Batalkan Pilihan
                    </button>

                    {/* Segmented Status Filter */}
                    <div className="ml-0 flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5 sm:ml-2">
                      {(['all', 'Belum Generate', 'Sudah Generate'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatusFilter(st)}
                          className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                            statusFilter === st
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {st === 'all' ? 'Semua Status' : st}
                        </button>
                      ))}
                    </div>

                    <span className="font-mono-tabular ml-1 text-xs text-slate-500">
                      {selectedIds.size > 0
                        ? `${selectedIds.size} terpilih · ${formatRupiah(selectedTotalBersih)}`
                        : `Menampilkan ${filteredRecords.length} dari ${periodRecords.length} dosen`}
                    </span>
                  </div>

                  {/* Primary Generation & Download Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={selectedRecords.length === 0 || batchProgress !== null}
                      onClick={() => handleGenerateBatch(selectedRecords, 'selected')}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Generate Terpilih ({selectedRecords.length})
                    </button>

                    <button
                      type="button"
                      disabled={periodRecords.length === 0 || batchProgress !== null}
                      onClick={() => handleGenerateBatch(periodRecords, 'all')}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#0F2D52] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#163f73] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <FileCheck2 className="h-3.5 w-3.5" />
                      Generate Semua ({periodRecords.length})
                    </button>

                    <button
                      type="button"
                      disabled={
                        (selectedRecords.length === 0 && kpiStats.generatedCount === 0) ||
                        batchProgress !== null
                      }
                      onClick={handleDownloadReadyPdfs}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download PDF
                    </button>
                  </div>
                </div>

                {/* Progress Indicator when Batch Generating */}
                {batchProgress && (
                  <div className="mt-3 rounded-md border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs text-blue-900">
                    <div className="flex items-center justify-between font-medium">
                      <span>Menyiapkan PDF dua halaman...</span>
                      <span className="font-mono-tabular">
                        {batchProgress.done} / {batchProgress.total} berkas
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-blue-200">
                      <div
                        className="h-full bg-blue-600 transition-all"
                        style={{
                          width: `${Math.round(
                            (batchProgress.done / Math.max(1, batchProgress.total)) * 100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Table State Handling: Loading / Empty / Populated */}
              {isLoading ? (
                <div className="divide-y divide-slate-100 p-5">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="flex items-center gap-4 py-3">
                      <div className="h-4 w-4 animate-pulse rounded bg-slate-200" />
                      <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />
                      <div className="h-4 flex-1 animate-pulse rounded bg-slate-200" />
                      <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                      <div className="h-4 w-24 animate-pulse rounded bg-slate-200" />
                    </div>
                  ))}
                </div>
              ) : periodRecords.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <FileSpreadsheet className="mx-auto h-10 w-10 text-slate-300" />
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    Data periode &ldquo;{currentPeriod.label}&rdquo; belum tersedia
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
                    Unggah file <span className="font-medium text-slate-700">Perhitungan.xlsx</span>{' '}
                    atau berkas CSV rekapitulasi yang memuat sheet{' '}
                    <span className="font-mono-tabular">{currentPeriod.sourceSheet}</span> untuk
                    memuat daftar dosen secara otomatis (Read-Only).
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#0F2D52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#163f73]"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Impor Perhitungan.xlsx / CSV
                  </button>
                </div>
              ) : filteredRecords.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <Search className="mx-auto h-8 w-8 text-slate-300" />
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">
                    Tidak ada dosen yang sesuai filter
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Ubah kata kunci pencarian atau reset filter status untuk menampilkan seluruh
                    dosen.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setDropdownLecturerNpp('');
                      setStatusFilter('all');
                    }}
                    className="mt-3 rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="max-h-[600px] overflow-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-600 shadow-[0_1px_0_0_rgba(226,232,240,1)]">
                      <tr>
                        <th className="w-10 px-4 py-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={allFilteredSelected}
                            onChange={handleHeaderCheckboxToggle}
                            aria-label="Pilih semua dosen yang tampil"
                            className="h-4 w-4 cursor-pointer rounded border-slate-300 text-[#0F2D52] focus:ring-blue-600"
                          />
                        </th>
                        <th className="w-12 px-2 py-2.5 font-semibold">No</th>
                        <th className="px-3 py-2.5 font-semibold">NPP</th>
                        <th className="px-3 py-2.5 font-semibold">Nama Dosen / Tendik</th>
                        <th className="px-3 py-2.5 font-semibold">No. Rekening</th>
                        <th className="px-3 py-2.5 text-right font-semibold">Total Honor</th>
                        <th className="px-3 py-2.5 text-right font-semibold">
                          Pajak ({settings.taxRatePercent}%)
                        </th>
                        <th className="px-3 py-2.5 text-right font-semibold">Honor Bersih</th>
                        <th className="px-3 py-2.5 font-semibold">Status</th>
                        <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredRecords.map((rec) => {
                        const isSelected = selectedIds.has(rec.id);
                        return (
                          <tr
                            key={rec.id}
                            className={`transition-colors ${
                              isSelected ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="px-4 py-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleSelectRow(rec.id)}
                                aria-label={`Pilih ${rec.nama}`}
                                className="h-4 w-4 cursor-pointer rounded border-slate-300 text-[#0F2D52] focus:ring-blue-600"
                              />
                            </td>
                            <td className="font-mono-tabular px-2 py-2.5 text-slate-500">
                              {rec.no}
                            </td>
                            <td className="font-mono-tabular whitespace-nowrap px-3 py-2.5 text-slate-700">
                              {rec.npp}
                            </td>
                            <td className="max-w-[260px] px-3 py-2.5">
                              <div className="truncate font-medium text-slate-900" title={rec.nama}>
                                {rec.nama}
                              </div>
                            </td>
                            <td className="font-mono-tabular whitespace-nowrap px-3 py-2.5 text-slate-600">
                              {rec.noRekening ? (
                                <span>{rec.noRekening}</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPreviewRecord(rec)}
                                  className="font-sans text-[11px] text-slate-400 underline decoration-dotted hover:text-blue-600"
                                >
                                  Belum terisi
                                </button>
                              )}
                            </td>
                            <td className="font-mono-tabular whitespace-nowrap px-3 py-2.5 text-right text-slate-700">
                              {formatRupiah(rec.honorKotor)}
                            </td>
                            <td className="font-mono-tabular whitespace-nowrap px-3 py-2.5 text-right text-amber-700">
                              {formatRupiah(rec.pajakNominal)}
                            </td>
                            <td className="font-mono-tabular whitespace-nowrap px-3 py-2.5 text-right font-semibold text-slate-900">
                              {formatRupiah(rec.honorBersih)}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5">
                              {rec.status === 'Sudah Generate' ? (
                                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                  Sudah Generate
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-slate-500">
                                  <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                  Belum Generate
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewRecord(rec)}
                                  className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
                                >
                                  <Eye className="h-3 w-3" />
                                  Pratinjau
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleGenerateSingle(rec)}
                                  className="inline-flex items-center gap-1 rounded bg-[#0F2D52] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#163f73]"
                                >
                                  <Download className="h-3 w-3" />
                                  PDF
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="mx-auto mt-6 max-w-[1360px] border-t border-slate-200 px-6 py-5 text-xs text-slate-500">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            Universitas Dian Nuswantoro · Sistem Pembuat Slip Honor Otomatis (Read-Only Engine)
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <span>Format Output: PDF 2 Halaman (Halaman 1 Slip Honor · Halaman 2 Rekap Jumlah Jaga)</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                const name = downloadUserManualPdf();
                showNotice('success', `Buku panduan penggunaan (${name}) berhasil diunduh.`);
              }}
              className="font-medium text-[#0F2D52] underline-offset-2 hover:underline"
            >
              Unduh Buku Panduan (PDF)
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {previewRecord && (
        <SlipPreviewModal
          record={previewRecord}
          period={currentPeriod}
          settings={settings}
          onClose={() => setPreviewRecord(null)}
          onDownloadPdf={handleGenerateSingle}
          onUpdateRekening={handleUpdateRekening}
        />
      )}

      {showGasModal && <GasExportModal onClose={() => setShowGasModal(false)} />}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onSave={(next) => {
            setSettings(next);
            showNotice('success', 'Pengaturan tanggal cetak, pejabat, dan pajak telah disimpan.');
          }}
          onClose={() => setShowSettingsModal(false)}
        />
      )}
    </div>
  );
}
