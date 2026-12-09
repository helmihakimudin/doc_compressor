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
    label: 'Maximum Quality',
    desc: 'Visually identical to the original while stripping redundant metadata.',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    desc: 'Optimal size-to-sharpness ratio for everyday work documents.',
  },
  {
    id: 'compact',
    label: 'Smallest Size',
    desc: 'Aggressive size reduction for archives and lightweight attachments.',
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
      aria-label="Compression settings"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold text-slate-900">Compression Profile</h2>
        {settings.preset === 'custom' && (
          <span className="text-xs font-medium text-blue-700">Custom</span>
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
                  <span className="text-[11px] font-medium text-blue-700">Active</span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-slate-500">{opt.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Image Settings */}
      <div className="mt-5 border-t border-slate-200 pt-4">
        <h3 className="text-xs font-semibold text-slate-900">Image Settings</h3>

        <div className="mt-3 space-y-3.5">
          <div>
            <label className="block text-xs text-slate-600">Output Format</label>
            <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'original', label: 'Original' },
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
                JPEG / WebP Quality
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
              PNG Color Optimization
            </label>
            <select
              id="png-palette"
              disabled={disabled}
              value={settings.pngColorCount}
              onChange={(e) => updateField('pngColorCount', Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value={0}>Pure Lossless (No Quantization)</option>
              <option value={512}>512 Colors (Ultra Crisp)</option>
              <option value={256}>256 Colors (Sharp Standard)</option>
              <option value={128}>128 Colors (Smaller File)</option>
            </select>
          </div>

          <div>
            <label htmlFor="max-dim" className="block text-xs text-slate-600">
              Maximum Dimension
            </label>
            <select
              id="max-dim"
              disabled={disabled}
              value={settings.maxImageDimension}
              onChange={(e) => updateField('maxImageDimension', Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value={0}>Keep Original Resolution</option>
              <option value={3840}>Max 3840 px (4K)</option>
              <option value={1920}>Max 1920 px (Full HD)</option>
              <option value={1280}>Max 1280 px (Web Document)</option>
            </select>
          </div>
        </div>
      </div>

      {/* PDF Settings */}
      <div className="mt-5 border-t border-slate-200 pt-4">
        <h3 className="text-xs font-semibold text-slate-900">PDF Settings</h3>

        <div className="mt-3 space-y-3.5">
          <div>
            <label className="block text-xs text-slate-600">Optimization Mode</label>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'smart', label: 'Smart (Sharp Text)' },
                  { id: 'raster', label: 'Scanned Doc' },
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
                ? 'Preserves selectable vector text while compressing embedded images inside the PDF.'
                : 'Renders each page into a compact image layer — ideal for large scanned PDFs.'}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="pdf-quality" className="text-slate-600">
                PDF Image Quality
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
                Scan Render Resolution
              </label>
              <select
                id="pdf-dpi"
                disabled={disabled}
                value={settings.pdfRasterDpi}
                onChange={(e) => updateField('pdfRasterDpi', Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                <option value={200}>200 DPI (High Clarity)</option>
                <option value={150}>150 DPI (Standard Reading)</option>
                <option value={120}>120 DPI (Smallest Size)</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Privacy & Office/Other Settings */}
      <div className="mt-5 border-t border-slate-200 pt-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-slate-900">Privacy &amp; Other Documents</h3>

        <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            disabled={disabled}
            checked={settings.stripMetadata}
            onChange={(e) => updateField('stripMetadata', e.target.checked)}
            className="mt-0.5 rounded border-slate-300 accent-blue-600"
          />
          <span>
            Strip confidential metadata (EXIF, GPS coordinates, document author)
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
            Compress embedded media inside DOCX, XLSX &amp; PPTX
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
            Pack text &amp; data files (TXT, CSV, JSON) into Level 9 ZIP
          </span>
        </label>
      </div>
    </aside>
  );
};
