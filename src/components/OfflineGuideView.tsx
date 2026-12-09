import React from 'react';
import { HardDrive, Lock, ShieldCheck, WifiOff } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export const OfflineGuideView: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-lg font-semibold text-slate-900">
              100% Local Processing &amp; Offline Ready
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              HHResize is built specifically for confidential files and environments with unreliable connectivity. All image, PDF, and Office compression engines are bundled locally with zero external API calls.
            </p>
          </div>
          <PWAInstallButton />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 md:grid-cols-2">
          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <Lock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Zero Uploads &amp; Zero External Servers
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Your files never leave the browser. Every read, optimization, and byte-level repackaging step executes strictly inside your device RAM.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <WifiOff className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Service Worker Offline Cache
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                After opening HHResize once on localhost or HTTPS, all scripts, fonts, and the local PDF worker are cached automatically so it keeps working even without Wi-Fi or internet.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Confidential Metadata Stripping
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Camera photos often embed GPS coordinates and device models (EXIF), while PDFs store author tags. The default privacy setting strips these automatically.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <HardDrive className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Installing on Desktop / Laptop
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Click <strong>Install App</strong> in the top bar (on localhost or HTTPS), or use the install icon in the Chrome / Microsoft Edge address bar to launch HHResize as a standalone local app.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-slate-900">
          How Compression Reduces Size Without Losing Quality
        </h3>
        <div className="mt-4 divide-y divide-slate-100 text-xs leading-relaxed text-slate-600">
          <div className="py-3 first:pt-0">
            <p className="font-semibold text-slate-900">01. PNG, JPEG, WebP &amp; SVG Images</p>
            <p className="mt-1">
              PNG files are optimized using smart palette quantization (UPNG) to dramatically cut file weight while preserving transparency and crisp edges. JPEG and WebP use perceptual encoding and never overwrite a file with a larger output.
            </p>
          </div>
          <div className="py-3">
            <p className="font-semibold text-slate-900">02. PDF Documents (Smart vs. Scanned Doc Mode)</p>
            <p className="mt-1">
              <strong>Smart Mode</strong> keeps all vector text razor-sharp and selectable while compressing embedded images and enabling PDF Object Streams. For oversized scanner-generated PDFs, switch to <strong>Scanned Doc</strong> mode at 150–200 DPI.
            </p>
          </div>
          <div className="py-3 last:pb-0">
            <p className="font-semibold text-slate-900">03. DOCX, XLSX, PPTX &amp; Other Files</p>
            <p className="mt-1">
              Office documents are unpacked locally, embedded media files are optimized according to your quality profile, and the archive is repacked at DEFLATE Level 9 for full compatibility with Word, Excel, PowerPoint, and LibreOffice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
