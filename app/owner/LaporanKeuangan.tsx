'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { TrendingUp, TrendingDown, Wallet, Plus, Trash2, Calendar } from 'lucide-react';

export interface TransaksiKeuangan {
  id: number;
  jenis: string;
  keterangan: string;
  nominal: number;
  tanggal: string;
}

interface LaporanKeuanganProps {
  transaksi: TransaksiKeuangan[];
  onRefresh: () => void;
}

const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);

export default function LaporanKeuangan({ transaksi, onRefresh }: LaporanKeuanganProps) {
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [ketPengeluaran, setKetPengeluaran] = useState('');
  const [nomPengeluaran, setNomPengeluaran] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const d = new Date();
      setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleTambahPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ketPengeluaran || !nomPengeluaran) return;

    const { error } = await supabase.from('transaksi_keuangan').insert([
      {
        jenis: 'pengeluaran',
        keterangan: ketPengeluaran.trim(),
        nominal: Number(nomPengeluaran),
      },
    ]);

    if (error) alert('Gagal mencatat pengeluaran: ' + error.message);
    else {
      setKetPengeluaran('');
      setNomPengeluaran('');
      onRefresh();
    }
  };

  const handleHapusTransaksi = async (id: number) => {
    if (!confirm('Hapus catatan transaksi ini?')) return;
    const { error } = await supabase.from('transaksi_keuangan').delete().eq('id', id);
    if (error) alert('Gagal menghapus transaksi: ' + error.message);
    else onRefresh();
  };

  const transaksiBulanIni = selectedMonth
    ? transaksi.filter((t) => t.tanggal && t.tanggal.startsWith(selectedMonth))
    : transaksi;
  const totalPemasukanPS = transaksiBulanIni
    .filter((t) => t.jenis === 'pemasukan_ps')
    .reduce((sum, t) => sum + t.nominal, 0);
  const totalPemasukanFnB = transaksiBulanIni
    .filter((t) => t.jenis === 'pemasukan_fnb')
    .reduce((sum, t) => sum + t.nominal, 0);
  const totalPengeluaran = transaksiBulanIni
    .filter((t) => t.jenis === 'pengeluaran')
    .reduce((sum, t) => sum + t.nominal, 0);
  const labaBersih = totalPemasukanPS + totalPemasukanFnB - totalPengeluaran;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 p-4 rounded-2xl shadow-xs">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Calendar className="w-4 h-4 text-emerald-600" />
          <span>Periode Laporan Bulanan:</span>
        </div>
        <input
          type="month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-indigo-600" /> Pemasukan Rental PS
          </p>
          <p className="text-2xl font-bold text-indigo-600 mt-2">{formatRp(totalPemasukanPS)}</p>
        </div>
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-amber-600" /> Pemasukan Food & Drink
          </p>
          <p className="text-2xl font-bold text-amber-600 mt-2">{formatRp(totalPemasukanFnB)}</p>
        </div>
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4 text-rose-600" /> Total Pengeluaran
          </p>
          <p className="text-2xl font-bold text-rose-600 mt-2">{formatRp(totalPengeluaran)}</p>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-200 p-5 rounded-2xl shadow-xs">
          <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-600" /> Laba Bersih Bulan Ini
          </p>
          <p
            className={`text-2xl font-extrabold mt-2 ${
              labaBersih >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {formatRp(labaBersih)}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleTambahPengeluaran}
        className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[220px]">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Catat Pengeluaran Operasional Manual
          </label>
          <input
            type="text"
            required
            placeholder="Contoh: Bayar token listrik / servis stik"
            value={ketPengeluaran}
            onChange={(e) => setKetPengeluaran(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-rose-500 focus:outline-none"
          />
        </div>
        <div className="w-48">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Nominal (Rp)</label>
          <input
            type="number"
            required
            min={1}
            placeholder="50000"
            value={nomPengeluaran}
            onChange={(e) => setNomPengeluaran(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-rose-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
        >
          <Plus className="w-4 h-4" /> Catat Pengeluaran
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
              <tr>
                <th className="px-5 py-3.5">Waktu</th>
                <th className="px-5 py-3.5">Kategori</th>
                <th className="px-5 py-3.5">Keterangan</th>
                <th className="px-5 py-3.5 text-right">Nominal</th>
                <th className="px-5 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transaksiBulanIni.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Belum ada transaksi pada periode bulan ini.
                  </td>
                </tr>
              ) : (
                transaksiBulanIni.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(t.tanggal).toLocaleString('id-ID')}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          t.jenis === 'pemasukan_ps'
                            ? 'bg-indigo-50 text-indigo-700'
                            : t.jenis === 'pemasukan_fnb'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {t.jenis === 'pemasukan_ps'
                          ? 'Sewa PS'
                          : t.jenis === 'pemasukan_fnb'
                          ? 'Food & Drink'
                          : 'Pengeluaran'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-800">{t.keterangan}</td>
                    <td
                      className={`px-5 py-3.5 text-right font-bold ${
                        t.jenis === 'pengeluaran' ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {t.jenis === 'pengeluaran' ? '-' : '+'}
                      {formatRp(t.nominal)}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        onClick={() => handleHapusTransaksi(t.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 transition"
                        title="Hapus transaksi"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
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