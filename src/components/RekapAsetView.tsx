import React, { useMemo } from 'react';
import { Printer } from 'lucide-react';
import { KIB_METADATA, KibDataMap, KibType, SchoolProfile } from '../types/bmd';
import { formatAngka, formatRupiah, terbilangRupiah } from '../utils/formatters';
import { OfficialKopSurat } from './OfficialKopSurat';

interface RekapAsetViewProps {
  kibData: KibDataMap;
  profile: SchoolProfile;
  onNavigateToKib: (kib: KibType) => void;
}

export const RekapAsetView: React.FC<RekapAsetViewProps> = ({
  kibData,
  profile,
  onNavigateToKib,
}) => {
  const kibTypes: KibType[] = ['A', 'B', 'C', 'D', 'E', 'F'];

  const { kibRows, roomRows, grandNilai, grandUnits, grandItems } = useMemo(() => {
    let totalNilai = 0;
    let totalUnits = 0;
    let totalItems = 0;
    const roomMap = new Map<
      string,
      { ruangan: string; items: number; units: number; baik: number; rusak: number; nilai: number }
    >();

    const perKib = kibTypes.map((k) => {
      const list = kibData[k] || [];
      let nilai = 0;
      let units = 0;
      let baik = 0;
      let rusak = 0;

      list.forEach((it: any) => {
        const val = Number(k === 'F' ? it.nilaiKontrak || 0 : it.harga || 0);
        const qty = k === 'B' || k === 'E' ? Math.max(1, Number(it.jumlah || 1)) : 1;
        nilai += val;
        units += qty;

        const cond = String(
          k === 'C' ? it.kondisiBangunan || 'B' : k === 'F' ? 'B' : it.kondisi || 'B'
        ).toUpperCase();
        const isDamaged =
          cond === 'KB' || cond === 'RB' || cond.includes('RUSAK') || cond.includes('KURANG');
        if (isDamaged) rusak += qty;
        else baik += qty;

        const room =
          k === 'A'
            ? it.penggunaan || 'Lahan Sekolah'
            : k === 'B'
            ? it.ruangan || it.keterangan || 'Ruang Umum'
            : k === 'C'
            ? it.letakAlamat || 'Gedung Sekolah'
            : k === 'D'
            ? it.letakLokasi || 'Lingkungan Sekolah'
            : k === 'E'
            ? 'Perpustakaan & Ekskul'
            : it.letakAlamat || 'Area Pembangunan';

        const prevRoom = roomMap.get(room) || {
          ruangan: room,
          items: 0,
          units: 0,
          baik: 0,
          rusak: 0,
          nilai: 0,
        };
        prevRoom.items += 1;
        prevRoom.units += qty;
        prevRoom.baik += isDamaged ? 0 : qty;
        prevRoom.rusak += isDamaged ? qty : 0;
        prevRoom.nilai += val;
        roomMap.set(room, prevRoom);
      });

      totalNilai += nilai;
      totalUnits += units;
      totalItems += list.length;

      return {
        kib: k,
        label: KIB_METADATA[k].buttonLabel,
        items: list.length,
        units,
        baik,
        rusak,
        nilai,
      };
    });

    return {
      kibRows: perKib,
      roomRows: Array.from(roomMap.values()).sort((a, b) => b.nilai - a.nilai),
      grandNilai: totalNilai,
      grandUnits: totalUnits,
      grandItems: totalItems,
    };
  }, [kibData]);

  return (
    <div className="space-y-5">
      <section className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Rekapitulasi Aset Sekolah (Per KIB &amp; Per Ruangan)
          </h2>
          <p className="text-xs text-slate-500">
            Ringkasan nilai, kondisi, dan sebaran aset milik {profile.namaUnit}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          CETAK REKAP ASET
        </button>
      </section>

      <section className="print-container bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <OfficialKopSurat profile={profile} />

        {/* Rekap per KIB */}
        <div className="space-y-2.5">
          <h3 className="font-display text-sm font-bold text-slate-900 uppercase">
            1. Rekapitulasi Aset per Golongan KIB (A s/d F)
          </h3>
          <div className="overflow-x-auto border border-slate-300">
            <table className="kib-print-table w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold text-center">
                  <th className="border border-slate-300 px-3 py-2">Golongan KIB</th>
                  <th className="border border-slate-300 px-3 py-2">Jumlah Baris</th>
                  <th className="border border-slate-300 px-3 py-2">Total Unit</th>
                  <th className="border border-slate-300 px-3 py-2">Kondisi Baik</th>
                  <th className="border border-slate-300 px-3 py-2">Rusak / KB</th>
                  <th className="border border-slate-300 px-3 py-2">Total Nilai Aset (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {kibRows.map((r) => (
                  <tr
                    key={r.kib}
                    onClick={() => onNavigateToKib(r.kib)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="border border-slate-200 px-3 py-2 font-bold text-slate-900">
                      {r.label}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular">
                      {formatAngka(r.items)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular">
                      {formatAngka(r.units)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular text-emerald-700 font-semibold">
                      {formatAngka(r.baik)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular text-amber-700 font-semibold">
                      {formatAngka(r.rusak)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-right font-mono-tabular font-bold">
                      {formatRupiah(r.nilai)}
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td className="border border-slate-300 px-3 py-2">TOTAL KESELURUHAN</td>
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono-tabular">
                    {formatAngka(grandItems)}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-center font-mono-tabular">
                    {formatAngka(grandUnits)}
                  </td>
                  <td colSpan={2} className="border border-slate-300 px-3 py-2 text-center">
                    -
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono-tabular text-blue-800">
                    {formatRupiah(grandNilai)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs italic text-slate-700">
            Terbilang: <strong>{terbilangRupiah(grandNilai)}</strong>
          </p>
        </div>

        {/* Rekap per Ruangan */}
        <div className="space-y-2.5">
          <h3 className="font-display text-sm font-bold text-slate-900 uppercase">
            2. Rekapitulasi Aset per Ruangan / Lokasi Penempatan
          </h3>
          <div className="overflow-x-auto border border-slate-300">
            <table className="kib-print-table w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold text-center">
                  <th className="border border-slate-300 px-3 py-2 w-10">No</th>
                  <th className="border border-slate-300 px-3 py-2">Ruangan / Lokasi</th>
                  <th className="border border-slate-300 px-3 py-2">Jumlah Jenis</th>
                  <th className="border border-slate-300 px-3 py-2">Total Unit</th>
                  <th className="border border-slate-300 px-3 py-2">Baik</th>
                  <th className="border border-slate-300 px-3 py-2">Rusak / KB</th>
                  <th className="border border-slate-300 px-3 py-2">Total Nilai (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {roomRows.map((rm, idx) => (
                  <tr key={rm.ruangan} className="hover:bg-slate-50">
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 font-semibold text-slate-900">
                      {rm.ruangan}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular">
                      {formatAngka(rm.items)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular">
                      {formatAngka(rm.units)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular text-emerald-700 font-semibold">
                      {formatAngka(rm.baik)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-mono-tabular text-amber-700 font-semibold">
                      {formatAngka(rm.rusak)}
                    </td>
                    <td className="border border-slate-200 px-3 py-2 text-right font-mono-tabular font-bold">
                      {formatRupiah(rm.nilai)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
