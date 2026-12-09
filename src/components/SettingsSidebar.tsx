import React from 'react';
import type { CompressionSettings, ImageOutputFormat, PdfCompressionMode, PresetMode } from '../types/compressor';
import { PRESET_SETTINGS } from '../utils/format';

interface SettingsSidebarProps {
  settings: CompressionSettings;
  onChange: (next: CompressionSettings) => void;
  disabled?: boolean;
}

const PRESET_OPTIONS: { id: Exclude<PresetMode, 'custom'>; label: string; desc: string }[] = [
  {
    id: 'lossless-visual',
    label: 'Kualitas Maksimal',
    desc: 'Hampir identik dengan file asli, menghapus metadata berlebih.',
  },
  {
    id: 'balanced',
    label: 'Seimbang',
    desc: 'Rasio ukuran & ketajaman optimal untuk dokumen kerja.',
  },
  {
    id: 'compact',
    label: 'Ukuran Terkecil',
    desc: 'Penghematan ruang paling agresif untuk arsip dan lampiran.',
  },
];

export const SettingsSidebar: React.FC<SettingsSidebarProps> = ({
  settings,
  onChange,
  disabled = false,
}) => {
  const applyPreset = (presetId: Exclude<PresetMode, 'custom'>) => {
    onChange({
      preset: presetId,
      ...PRESET_SETTINGS[presetId],
    });
  };

  const updateField = <K extends keyof CompressionSettings>(
    key: K,
    value: CompressionSettings[K]
  ) => {
    onChange({
      ...settings,
      preset: 'custom',
      [key]: value,
    });
  };

  return (
    <aside
      aria-label="Pengaturan kompresi"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-900">Profil Kompresi</h2>
        {settings.preset === 'custom' && (
          <span className="text-xs font-medium text-blue-700">Kustom</span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2">
        {PRESET_OPTIONS.map((opt) => {
          const active = settings.preset === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={disabled}
              onClick={() => applyPreset(opt.id)}
              className={`w-full rounded-lg border px-3.5 py-2.5 text-left transition-colors cursor-pointer disabled:opacity-50 ${
                active
                  ? 'border-blue-600 bg-blue-50/70 text-slate-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">{opt.label}</span>
                {active && (
                  <span className="text-[11px] font-medium text-blue-700">Aktif</span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-slate-500">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Image Settings */}
      <div className="mt-5 border-t border-slate-200 pt-4">
        <h3 className="text-xs font-semibold text-slate-900">Pengaturan Gambar</h3>

        <div className="mt-3 space-y-3.5">
          <div>
            <label className="block text-xs text-slate-600">Format Keluaran</label>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'original', label: 'Asli' },
                  { id: 'webp', label: 'WebP' },
                  { id: 'jpeg', label: 'JPEG' },
                ] as { id: ImageOutputFormat; label: string }[]
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateField('imageFormat', fmt.id)}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    settings.imageFormat === fmt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="img-quality" className="text-slate-600">
                Kualitas JPEG / WebP
              </label>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {settings.imageQuality}%
              </span>
            </div>
            <input
              id="img-quality"
              type="range"
              min={50}
              max={96}
              step={2}
              disabled={disabled}
              value={settings.imageQuality}
              onChange={(e) => updateField('imageQuality', Number(e.target.value))}
              className="mt-1.5 w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <label htmlFor="png-palette" className="block text-xs text-slate-600">
              Optimasi Warna PNG
            </label>
            <select
              id="png-palette"
              disabled={disabled}
              value={settings.pngColorCount}
              onChange={(e) => updateField('pngColorCount', Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value={0}>Lossless Murni (Tanpa Kuantisasi)</option>
              <option value={512}>512 Warna (Ultra Tajam)</option>
              <option value={256}>256 Warna (Standar Tajam)</option>
              <option value={128}>128 Warna (Ukuran Lebih Kecil)</option>
            </select>
          </div>

          <div>
            <label htmlFor="max-dim" className="block text-xs text-slate-600">
              Batas Dimensi Maksimal
            </label>
            <select
              id="max-dim"
              disabled={disabled}
              value={settings.maxImageDimension}
              onChange={(e) => updateField('maxImageDimension', Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value={0}>Pertahankan Resolusi Asli</option>
              <option value={3840}>Maks. 3840 px (4K)</option>
              <option value={1920}>Maks. 1920 px (Full HD)</option>
              <option value={1280}>Maks. 1280 px (Dokumen Web)</option>
            </select>
          </div>
        </div>
      </div>

      {/* PDF Settings */}
      <div className="mt-5 border-t border-slate-200 pt-4">
        <h3 className="text-xs font-semibold text-slate-900">Pengaturan PDF</h3>

        <div className="mt-3 space-y-3.5">
          <div>
            <label className="block text-xs text-slate-600">Metode Optimasi</label>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'smart', label: 'Cerdas (Teks Tajam)' },
                  { id: 'raster', label: 'Dokumen Scan' },
                ] as { id: PdfCompressionMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateField('pdfMode', m.id)}
                  className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer truncate ${
                    settings.pdfMode === m.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-slate-500">
              {settings.pdfMode === 'smart'
                ? 'Menjaga teks vektor tetap dapat diseleksi sambil mengompresi gambar di dalam PDF.'
                : 'Merender ulang tiap halaman sebagai gambar padat — cocok untuk PDF hasil scan besar.'}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="pdf-quality" className="text-slate-600">
                Kualitas Gambar PDF
              </label>
              <span className="font-mono font-medium text-slate-900 tabular-nums">
                {settings.pdfImageQuality}%
              </span>
            </div>
            <input
              id="pdf-quality"
              type="range"
              min={55}
              max={95}
              step={2}
              disabled={disabled}
              value={settings.pdfImageQuality}
              onChange={(e) => updateField('pdfImageQuality', Number(e.target.value))}
              className="mt-1.5 w-full accent-blue-600 cursor-pointer"
            />
          </div>

          {settings.pdfMode === 'raster' && (
            <div>
              <label htmlFor="pdf-dpi" className="block text-xs text-slate-600">
                Resolusi Halaman Scan
              </label>
              <select
                id="pdf-dpi"
                disabled={disabled}
                value={settings.pdfRasterDpi}
                onChange={(e) => updateField('pdfRasterDpi', Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value={200}>200 DPI (Sangat Tajam)</option>
                <option value={150}>150 DPI (Standar Baca)</option>
                <option value={120}>120 DPI (Ukuran Minimal)</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Privacy & Office/Other Settings */}
      <div className="mt-5 border-t border-slate-200 pt-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-slate-900">Privasi & Dokumen Lain</h3>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            disabled={disabled}
            checked={settings.stripMetadata}
            onChange={(e) => updateField('stripMetadata', e.target.checked)}
            className="mt-0.5 rounded border-slate-300 accent-blue-600"
          />
          <span>
            Hapus metadata rahasia (EXIF, lokasi GPS, penulis dokumen)
          </span>
        </label>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            disabled={disabled}
            checked={settings.officeOptimizeMedia}
            onChange={(e) => updateField('officeOptimizeMedia', e.target.checked)}
            className="mt-0.5 rounded border-slate-300 accent-blue-600"
          />
          <span>
            Kompresi media di dalam DOCX, XLSX & PPTX
          </span>
        </label>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            disabled={disabled}
            checked={settings.packOtherToZip}
            onChange={(e) => updateField('packOtherToZip', e.target.checked)}
            className="mt-0.5 rounded border-slate-300 accent-blue-600"
          />
          <span>
            Kemas dokumen teks/data (TXT, CSV, JSON) ke arsip ZIP Level 9
          </span>
        </label>
      </div>
    </aside>
  );
};
