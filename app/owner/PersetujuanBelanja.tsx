'use client';

import React from 'react';
import { supabase } from '@/lib/supabase';
import { ProdukOwner } from './KelolaProduk';
import { CheckCircle2, XCircle, Trash2 } from 'lucide-react';

export interface PengajuanBelanjaOwner {
  id: number;
  produk_id: number | null;
  nama_barang: string;
  kategori: string;
  jumlah_diminta: number;
  estimasi_biaya: number;
  catatan: string | null;
  diajukan_oleh: string;
  status: 'menunggu' | 'disetujui' | 'ditolak';
  tanggal_pengajuan: string;
}

interface PersetujuanBelanjaProps {
  pengajuanList: PengajuanBelanjaOwner[];
  produk: ProdukOwner[];
  onRefresh: () => void;
}

const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);

export default function PersetujuanBelanja({
  pengajuanList,
  produk,
  onRefresh,
}: PersetujuanBelanjaProps) {
  const handleSetujuiPengajuan = async (item: PengajuanBelanjaOwner) => {
    const konfirmasi = confirm(
      `Setujui belanja "${item.nama_barang}" (+${item.jumlah_diminta} pcs) dengan estimasi biaya ${formatRp(
        item.estimasi_biaya
      )}?\n\nStok produk akan otomatis bertambah dan biaya dicatat ke pengeluaran.`
    );
    if (!konfirmasi) return;

    const { error: errUpdate } = await supabase
      .from('pengajuan_belanja')
      .update({ status: 'disetujui' })
      .eq('id', item.id);

    if (errUpdate) {
      alert('Gagal menyetujui pengajuan: ' + errUpdate.message);
      return;
    }

    if (item.produk_id) {
      const existingProd = produk.find((p) => p.id === item.produk_id);
      if (existingProd) {
        await supabase
          .from('produk_stok')
          .update({ stok: existingProd.stok + item.jumlah_diminta })
          .eq('id', existingProd.id);
      }
    }

    if (item.estimasi_biaya > 0) {
      await supabase.from('transaksi_keuangan').insert([
        {
          produk_id: item.produk_id,
          jenis: 'pengeluaran',
          keterangan: `Belanja Stok (${item.kategori}): ${item.nama_barang} (+${item.jumlah_diminta} pcs)`,
          nominal: item.estimasi_biaya,
        },
      ]);
    }

    onRefresh();
  };

  const handleTolakPengajuan = async (item: PengajuanBelanjaOwner) => {
    if (!confirm(`Tolak pengajuan belanja "${item.nama_barang}"?`)) return;
    const { error } = await supabase
      .from('pengajuan_belanja')
      .update({ status: 'ditolak' })
      .eq('id', item.id);

    if (error) alert('Gagal menolak pengajuan: ' + error.message);
    else onRefresh();
  };

  const handleHapusPengajuan = async (id: number) => {
    if (!confirm('Hapus riwayat pengajuan ini?')) return;
    await supabase.from('pengajuan_belanja').delete().eq('id', id);
    onRefresh();
  };

  const menungguCount = pengajuanList.filter((p) => p.status === 'menunggu').length;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Hasil Pelaporan & Persetujuan Belanja Kasir
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Menyetujui pengajuan akan otomatis menambah stok barang terdaftar dan mencatat biaya ke
            pengeluaran.
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
          Menunggu Persetujuan: {menungguCount}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
              <tr>
                <th className="px-5 py-3.5">Waktu & Pelapor</th>
                <th className="px-5 py-3.5">Barang Diajukan</th>
                <th className="px-5 py-3.5">Kategori</th>
                <th className="px-5 py-3.5">Jumlah</th>
                <th className="px-5 py-3.5">Estimasi Biaya</th>
                <th className="px-5 py-3.5">Catatan</th>
                <th className="px-5 py-3.5 text-center">Persetujuan Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pengajuanList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Belum ada laporan pengajuan belanja dari kasir.
                  </td>
                </tr>
              ) : (
                pengajuanList.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="text-xs font-semibold text-slate-800">
                        {item.diajukan_oleh}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {new Date(item.tanggal_pengajuan).toLocaleString('id-ID')}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {item.nama_barang}
                      {!item.produk_id && (
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-violet-100 text-violet-700 font-semibold">
                          Item Baru
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          item.kategori.toLowerCase() === 'drink'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-orange-50 text-orange-700'
                        }`}
                      >
                        {item.kategori}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-indigo-600">
                      +{item.jumlah_diminta} pcs
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-slate-800">
                      {formatRp(item.estimasi_biaya)}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500 max-w-xs">
                      {item.catatan || '-'}
                    </td>
                    <td className="px-5 py-3.5 text-center whitespace-nowrap">
                      {item.status === 'menunggu' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleSetujuiPengajuan(item)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 shadow-2xs transition"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Setujui
                          </button>
                          <button
                            onClick={() => handleTolakPengajuan(item)}
                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1 transition"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Tolak
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                              item.status === 'disetujui'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {item.status}
                          </span>
                          <button
                            onClick={() => handleHapusPengajuan(item.id)}
                            title="Hapus riwayat"
                            className="text-slate-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}