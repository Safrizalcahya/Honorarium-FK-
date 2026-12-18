export type ExamPeriodType = 'UTS' | 'UAS' | 'OSCE' | 'SOCA';

export interface PeriodConfig {
  id: string;
  label: string;
  type: ExamPeriodType;
  semester: string;
  sourceSheet: string;
  faculty: string;
  university: string;
  signatoryKetua: string;
  signatoryWadek: string;
  signatoryDekan: string;
}

export interface RekapJagaDetail {
  utsKoordinatorPengawas: number;
  utsPendamping: number;
  osceKoordinatorPengawas: number;
  oscePenguji: number;
  osceProbandus: number;
  uasKoordinatorPengawas: number;
  uasPendamping: number;
  socaPenguji: number;
  pembuatanSoalKelas: number;
  koreksiMhs: number;
  totalJumlahJaga: number;
}

export interface LecturerHonorRecord {
  id: string;
  no: number;
  npp: string;
  nama: string;
  noRekening: string;
  namaBank: string;
  periodId: string;
  // Komponen honorarium
  honorPanitia: number;
  honorOsce: number;
  honorSoca: number;
  honorSoal: number;
  jumlahSoalKelas: number;
  honorKoreksi: number;
  jumlahKoreksiMhs: number;
  honorKoorPengawas: number;
  jumlahKoorPengawas: number;
  honorPengawas: number;
  jumlahPengawas: number;
  // Perhitungan total & pajak
  honorKotor: number;
  pajakPersen: number;
  pajakNominal: number;
  honorBersih: number;
  terbilang: string;
  // Halaman 2 Rekap Jumlah Jaga
  rekapJaga: RekapJagaDetail;
  // Status generate
  status: 'Belum Generate' | 'Sudah Generate';
  lastGeneratedAt?: string;
}

export interface SlipSettings {
  facultyName: string;
  universityName: string;
  printDate: string;
  ketuaPelaksana: string;
  wakilDekan: string;
  dekan: string;
  taxRatePercent: number;
  showNominalOnPage2: boolean;
  bankNameDefault: string;
}

export interface GenerationHistoryEntry {
  id: string;
  timestamp: string;
  periodId: string;
  periodLabel: string;
  facultyName: string;
  lecturerCount: number;
  lecturerNames: string[];
  lecturerIds: string[];
  totalHonorBersih: number;
  mode: 'single' | 'selected' | 'all';
  fileName: string;
}
