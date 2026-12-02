import React, { useMemo, useState } from 'react';
import { Printer, Search, ArrowLeft } from 'lucide-react';
import { KIB_METADATA, KibDataMap, KibType, SchoolProfile } from '../types/bmd';
import { formatRupiah } from '../utils/formatters';
import { BarcodeSvg, QrCodeImg } from './BarcodeCanvas';
import { OfficialKopSurat } from './OfficialKopSurat';

interface InventoryCardViewProps {
  kibData: KibDataMap;
  profile: SchoolProfile;
  focusedAsset?: { kib: KibType; id: string } | null;
  onClearFocus: () => void;
  onBackToKib: (kib: KibType) => void;
}

interface NormalizedCardAsset {
  kib: KibType;
  id: string;
  kodeBarang: string;
  namaBarang: string;
  nomorRegister: string;
  tahun: string;
  spesifikasi: string;
  lokasi: string;
  asalUsul: string;
  harga: number;
  kondisi: string;
}

export const InventoryCardView: React.FC<InventoryCardViewProps> = ({
  kibData,
  profile,
  focusedAsset,
  onClearFocus,
  onBackToKib,
}) => {
  const [filterKib, setFilterKib] = useState<'ALL' | KibType>(
    focusedAsset ? focusedAsset.kib : 'ALL'
  );
  const [searchQuery, setSearchQuery] = useState('');

  const allCards = useMemo<NormalizedCardAsset[]>(() => {
    const out: NormalizedCardAsset[] = [];

    kibData.A.forEach((x) =>
      out.push({
        kib: 'A',
        id: x.id,
        kodeBarang: x.kodeBarang || '1.3.1',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '0001',
        tahun: x.tahunPengadaan || '-',
        spesifikasi: `Luas ${x.luas} m2 · ${x.statusHak || '-'}`,
        lokasi: x.letakAlamat || profile.namaUnit,
        asalUsul: x.asalUsul || '-',
        harga: x.harga || 0,
        kondisi: x.kondisi || 'B',
      })
    );

    kibData.B.forEach((x) =>
      out.push({
        kib: 'B',
        id: x.id,
        kodeBarang: x.kodeBarang || '1.3.2',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '0001',
        tahun: x.tahunPembelian || '-',
        spesifikasi: [x.merekTipe, x.ukuranCC, x.bahan].filter(Boolean).join(' · ') || '-',
        lokasi: x.ruangan || x.keterangan || profile.namaUnit,
        asalUsul: x.asalUsul || '-',
        harga: x.harga || 0,
        kondisi: x.kondisi || 'B',
      })
    );

    kibData.C.forEach((x) =>
      out.push({
        kib: 'C',
        id: x.id,
        kodeBarang: x.kodeBarang || '1.3.3',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '0001',
        tahun: (x.dokumenTanggal || x.tahunPerolehan || '-').slice(0, 10),
        spesifikasi: `Luas Lantai ${x.luasLantai} m2 · ${x.konstruksiBeton}`,
        lokasi: x.letakAlamat || profile.namaUnit,
        asalUsul: x.asalUsul || '-',
        harga: x.harga || 0,
        kondisi: String(x.kondisiBangunan || 'B'),
      })
    );

    kibData.D.forEach((x) =>
      out.push({
        kib: 'D',
        id: x.id,
        kodeBarang: x.kodeBarang || '1.3.4',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '0001',
        tahun: (x.dokumenTanggal || x.tahunPerolehan || '-').slice(0, 10),
        spesifikasi: `${x.konstruksi || '-'} · Luas ${x.luas} m2`,
        lokasi: x.letakLokasi || profile.namaUnit,
        asalUsul: x.asalUsul || '-',
        harga: x.harga || 0,
        kondisi: String(x.kondisi || 'B'),
      })
    );

    kibData.E.forEach((x) =>
      out.push({
        kib: 'E',
        id: x.id,
        kodeBarang: x.kodeBarang || '1.3.5',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '0001',
        tahun: x.tahunCetakPembelian || '-',
        spesifikasi:
          x.bukuJudulPencipta && x.bukuJudulPencipta !== '-'
            ? `${x.bukuJudulPencipta} (${x.jumlah} unit)`
            : `${x.kesenianAsalDaerah || x.hewanJenis || '-'} (${x.jumlah} unit)`,
        lokasi: profile.namaUnit,
        asalUsul: x.asalUsul || '-',
        harga: x.harga || 0,
        kondisi: x.kondisi || 'B',
      })
    );

    kibData.F.forEach((x) =>
      out.push({
        kib: 'F',
        id: x.id,
        kodeBarang: x.kodeBarang || '1.3.6',
        namaBarang: x.namaBarang,
        nomorRegister: x.nomorRegister || '0001',
        tahun: x.tanggalMulai || '-',
        spesifikasi: `Bangunan ${x.bangunan} · Luas ${x.luas} m2`,
        lokasi: x.letakAlamat || profile.namaUnit,
        asalUsul: x.asalUsulPembiayaan || '-',
        harga: x.nilaiKontrak || 0,
        kondisi: 'Dalam Pengerjaan',
      })
    );

    return out;
  }, [kibData, profile.namaUnit]);

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCards.filter((c) => {
      if (focusedAsset && (c.kib !== focusedAsset.kib || c.id !== focusedAsset.id)) {
        return false;
      }
      if (filterKib !== 'ALL' && c.kib !== filterKib) return false;
      if (q) {
        return (
          c.kodeBarang.toLowerCase().includes(q) ||
          c.namaBarang.toLowerCase().includes(q) ||
          c.nomorRegister.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allCards, filterKib, searchQuery, focusedAsset]);

  return (
    <div className="space-y-5">
      <section className="no-print bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Kartu Inventaris Barang &amp; Label Barcode
            </h2>
            <p className="text-xs text-slate-500">
              Terkoneksi otomatis dengan data KIB A s/d KIB F. Setiap penambahan barang langsung
              menghasilkan kartu &amp; barcode di sini.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {focusedAsset && (
              <button
                type="button"
                onClick={() => {
                  onClearFocus();
                  setFilterKib('ALL');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Tampilkan Semua Kartu
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak Kartu Inventaris
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                onClearFocus();
                setSearchQuery(e.target.value);
              }}
              placeholder="Cari Kode Barang, Nama Barang, atau Nomor Register..."
              className="w-full text-sm pl-9 pr-3 py-2 border border-slate-300 rounded-md"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-md">
            {(['ALL', 'A', 'B', 'C', 'D', 'E', 'F'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  onClearFocus();
                  setFilterKib(k);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                  filterKib === k && !focusedAsset
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {k === 'ALL' ? 'Semua KIB' : `KIB ${k}`}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="print-container space-y-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <OfficialKopSurat profile={profile} />
        </div>

        {filteredCards.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center text-sm text-slate-500">
            Tidak ada kartu inventaris barang yang cocok dengan filter saat ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:grid-cols-2">
          {filteredCards.map((card) => {
            const barcodeVal = `${card.kodeBarang}.${card.nomorRegister}`.replace(/\s+/g, '');
            const qrPayload = JSON.stringify({
              unit: profile.namaUnit,
              kodeLokasi: profile.kodeLokasi,
              kib: `KIB ${card.kib}`,
              kodeBarang: card.kodeBarang,
              register: card.nomorRegister,
              nama: card.namaBarang,
              tahun: card.tahun,
              nilai: card.harga,
            });

            return (
              <article
                key={`${card.kib}-${card.id}`}
                className="bg-white border-2 border-slate-800 rounded-md p-4 flex flex-col justify-between gap-3 break-inside-avoid"
              >
                <div className="border-b-2 border-slate-800 pb-2 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] font-bold tracking-wide text-slate-900 uppercase">
                      {profile.namaOpd}
                    </div>
                    <div className="font-display text-sm font-bold text-slate-900">
                      {profile.namaUnit}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-slate-600">
                      Kode Lokasi: {profile.kodeLokasi}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[11px] font-bold text-teal-800">
                      KIB {card.kib} · {KIB_METADATA[card.kib].shortTitle}
                    </div>
                    <div className="font-mono-tabular text-xs font-bold text-slate-900">
                      Reg: {card.nomorRegister}
                    </div>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 text-xs flex-1 min-w-0">
                    <div className="font-display text-sm font-bold text-slate-900">
                      {card.namaBarang}
                    </div>
                    <div className="font-mono-tabular text-xs font-semibold text-teal-800">
                      Kode: {card.kodeBarang}
                    </div>
                    <div className="text-slate-600">Spesifikasi: {card.spesifikasi}</div>
                    <div className="text-slate-600">Lokasi: {card.lokasi}</div>
                    <div className="text-slate-600">
                      Tahun: <span className="font-mono-tabular">{card.tahun}</span> · Asal:{' '}
                      {card.asalUsul} · Kondisi: <strong>{card.kondisi}</strong>
                    </div>
                    <div className="font-mono-tabular font-bold text-slate-900 pt-0.5">
                      Nilai: {formatRupiah(card.harga)}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <QrCodeImg value={qrPayload} size={78} />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-3">
                  <BarcodeSvg value={barcodeVal} height={32} />
                  <button
                    type="button"
                    onClick={() => onBackToKib(card.kib)}
                    className="no-print inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Buka di KIB {card.kib}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
      </section>
    </div>
  );
};
