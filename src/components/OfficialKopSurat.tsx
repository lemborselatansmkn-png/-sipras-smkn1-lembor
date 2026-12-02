import React from 'react';
import { SchoolProfile } from '../types/bmd';
import {
  DEFAULT_LOGO_NTT_DATA_URL,
  DEFAULT_LOGO_SMK_DATA_URL,
} from '../utils/kopLogos';

interface OfficialKopSuratProps {
  profile: SchoolProfile;
  forceShow?: boolean;
  compact?: boolean;
  hideLogos?: boolean;
}

export const OfficialKopSurat: React.FC<OfficialKopSuratProps> = ({
  profile,
  forceShow = false,
  compact = false,
  hideLogos = false,
}) => {
  const isVisible = forceShow || profile.showKopInReports !== false;
  if (!isVisible) return null;

  const leftLogo = profile.logoKiriDataUrl || DEFAULT_LOGO_NTT_DATA_URL;
  const rightLogo = profile.logoKananDataUrl || DEFAULT_LOGO_SMK_DATA_URL;

  // If user uploaded a complete custom Kop image and chose to use it (only when logos are allowed)
  if (!hideLogos && profile.useCustomKopImage && profile.kopCustomImageDataUrl) {
    return (
      <div className="kop-surat-block w-full bg-white text-black select-none break-inside-avoid">
        <img
          src={profile.kopCustomImageDataUrl}
          alt="Kop Surat Resmi Sekolah"
          className="w-full h-auto max-h-44 object-contain mx-auto block"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div className="kop-surat-block w-full bg-white text-black break-inside-avoid">
      <div
        className={`flex items-center justify-between gap-3 sm:gap-5 ${
          compact ? 'px-2 py-2' : 'px-2 sm:px-4 py-2.5'
        }`}
      >
        {/* Logo Kiri: Provinsi NTT */}
        {!hideLogos && (
          <div className="shrink-0 flex items-center justify-center">
            <img
              src={leftLogo}
              alt="Logo Provinsi Nusa Tenggara Timur"
              className={`${
                compact
                  ? 'w-14 h-16 sm:w-16 sm:h-[72px]'
                  : 'w-16 h-[72px] sm:w-[82px] sm:h-[90px]'
              } object-contain block`}
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        {/* Teks di Tengah: 7 Baris Resmi */}
        <div className="flex-1 text-center text-black leading-tight space-y-0.5 min-w-0">
          <div className="font-bold uppercase tracking-wide text-[11px] sm:text-[13px] md:text-[14px]">
            {profile.kopBaris1 || 'PEMERINTAH PROVINSI NUSA TENGGARA TIMUR'}
          </div>
          <div className="font-bold uppercase tracking-wide text-[11px] sm:text-[13px] md:text-[14px]">
            {profile.kopBaris2 || 'DINAS PENDIDIKAN DAN KEBUDAYAAN'}
          </div>
          <div className="font-bold uppercase tracking-wide text-[10.5px] sm:text-[12px] md:text-[13px]">
            {profile.kopBaris3 || 'CABANG DINAS PENDIDIKAN WILAYAH VI'}
          </div>
          <div className="font-bold uppercase text-[9.5px] sm:text-[11px] md:text-[12px]">
            {profile.kopBaris4 || '(KAB. MANGGARAI BARAT, KAB. MANGGARAI KAB. MANGGARAI TIMUR)'}
          </div>
          <div className="font-bold uppercase tracking-wide text-[11.5px] sm:text-[14px] md:text-[15px] pt-0.5">
            {profile.kopBaris5 || 'SEKOLAH MENENGAH KEJURUAN NEGERI 1 LEMBOR SELATAN'}
          </div>
          <div className="font-bold text-[10px] sm:text-[11px]">
            Email : {profile.kopEmail || 'smknlemborselatan966@gmail.com'}
          </div>
          <div className="font-bold text-[9.5px] sm:text-[10.5px]">
            Alamat: {profile.kopAlamat || 'Wae Mege-Desa Watu Tiri-Kec. Lembor Selatan-Kab. Manggarai Barat-Prov.NTT'}
          </div>
        </div>

        {/* Logo Kanan: SMK Negeri 1 Lembor Selatan */}
        {!hideLogos && (
          <div className="shrink-0 flex items-center justify-center">
            <img
              src={rightLogo}
              alt="Logo SMK Negeri 1 Lembor Selatan"
              className={`${
                compact
                  ? 'w-14 h-16 sm:w-16 sm:h-[72px]'
                  : 'w-16 h-[72px] sm:w-[82px] sm:h-[90px]'
              } object-contain block`}
              referrerPolicy="no-referrer"
            />
          </div>
        )}
      </div>

      {/* Garis ganda tebal di bawah teks: garis atas tipis, garis bawah tebal hitam, dan garis ganda di bawahnya */}
      <div className="mt-1.5 space-y-[2px]">
        <div className="h-[1px] bg-black w-full" />
        <div className="h-[3.5px] bg-black w-full" />
        <div className="h-[1px] bg-black w-full" />
      </div>
    </div>
  );
};
