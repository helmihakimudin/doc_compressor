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
              Pemrosesan 100% Lokal & Siap Tanpa Internet
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              RingkasLokal dirancang khusus untuk dokumen sensitif dan lingkungan dengan jaringan tidak stabil. Seluruh mesin kompresi gambar, PDF, dan dokumen Office dibundel di perangkat Anda tanpa panggilan API eksternal.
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
                Nol Upload & Nol Server Eksternal
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                File Anda tidak pernah meninggalkan browser. Semua proses baca, optimasi, dan penyusunan ulang byte berlangsung di RAM lokal perangkat Anda.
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
                Setelah dibuka satu kali, seluruh kode aplikasi, worker PDF, dan jenis huruf tersimpan otomatis di cache browser sehingga tetap berjalan meski Wi-Fi atau internet mati total.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Pembersihan Metadata Rahasia
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Foto dari kamera/ponsel sering menyimpan koordinat GPS dan tipe perangkat (EXIF). PDF juga menyimpan nama penulis. Opsi bawaan menghapus jejak ini secara otomatis.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
              <HardDrive className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Cara Memasang di Komputer / Laptop
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Klik tombol <strong>Pasang di Perangkat</strong> di kanan atas, atau gunakan ikon instalasi di bilah alamat Chrome / Microsoft Edge untuk membuka RingkasLokal seperti aplikasi desktop mandiri.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-sm font-semibold text-slate-900">
          Cara Kerja Kompresi Tanpa Mengurangi Kualitas
        </h3>
        <div className="mt-4 divide-y divide-slate-100 text-xs leading-relaxed text-slate-600">
          <div className="py-3 first:pt-0">
            <p className="font-semibold text-slate-900">01. Gambar PNG, JPEG, WebP & SVG</p>
            <p className="mt-1">
              PNG dioptimalkan dengan kuantisasi palet cerdas (UPNG) sehingga ukuran turun drastis sambil menjaga transparansi dan ketajaman tepi. JPEG dan WebP menggunakan encoding perseptual berkualitas tinggi tanpa pembesaran ukuran palsu.
            </p>
          </div>
          <div className="py-3">
            <p className="font-semibold text-slate-900">02. Dokumen PDF (Mode Cerdas vs Dokumen Scan)</p>
            <p className="mt-1">
              Mode <strong>Cerdas</strong> mempertahankan seluruh teks vektor tetap tajam dan dapat diseleksi, sambil mengompresi gambar tertanam dan mengaktifkan Object Streams. Untuk PDF hasil pemindaian kamera/scanner berukuran sangat besar, gunakan mode <strong>Dokumen Scan</strong> pada 150–200 DPI.
            </p>
          </div>
          <div className="py-3 last:pb-0">
            <p className="font-semibold text-slate-900">03. DOCX, XLSX, PPTX & Berkas Lain</p>
            <p className="mt-1">
              Dokumen Office dibuka secara lokal, gambar di dalam folder media dokumen dioptimalkan sesuai profil kualitas, lalu dikemas ulang dengan DEFLATE Level 9 agar tetap 100% kompatibel di Word, Excel, PowerPoint, dan LibreOffice.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
