'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ProdukStok } from './BillingGrid';
import { Package, ClipboardList, Send, Search, X, ChevronDown, PlusCircle } from 'lucide-react';

export interface PengajuanBelanja {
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

interface StokPengajuanKasirProps {
  produk: ProdukStok[];
  pengajuanList: PengajuanBelanja[];
  onRefresh: () => void;
}

const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);

export default function StokPengajuanKasir({
  produk,
  pengajuanList,
  onRefresh,
}: StokPengajuanKasirProps) {
  const [ajukanProdukId, setAjukanProdukId] = useState<string>('custom');
  const [searchProdukQuery, setSearchProdukQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [ajukanNama, setAjukanNama] = useState('');
  const [ajukanKategori, setAjukanKategori] = useState<'Food' | 'Drink'>('Food');
  const [ajukanJumlah, setAjukanJumlah] = useState<number>(10);
  const [ajukanBiaya, setAjukanBiaya] = useState<string>('');
  const [ajukanCatatan, setAjukanCatatan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handlePilihProdukAjukan = (val: string) => {
    setAjukanProdukId(val);
    setDropdownOpen(false);

    if (val === 'custom') {
      setSearchProdukQuery('');
      setAjukanNama('');
      setAjukanKategori('Food');
    } else {
      const prod = produk.find((p) => p.id === Number(val));
      if (prod) {
        setSearchProdukQuery(prod.nama_barang);
        setAjukanNama(prod.nama_barang);
        setAjukanKategori(prod.kategori.toLowerCase() === 'drink' ? 'Drink' : 'Food');
      }
    }
  };

  const handleQuickAjukan = (prod: ProdukStok) => {
    setAjukanProdukId(String(prod.id));
    setSearchProdukQuery(prod.nama_barang);
    setDropdownOpen(false);
    setAjukanNama(prod.nama_barang);
    setAjukanKategori(prod.kategori.toLowerCase() === 'drink' ? 'Drink' : 'Food');
    setAjukanJumlah(15);
    setAjukanCatatan(`Stok tersisa ${prod.stok} pcs, perlu restock`);
  };

  const handleKirimPengajuan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ajukanNama.trim() || ajukanJumlah < 1) return;

    setSubmitting(true);
    const namaKasir =
      localStorage.getItem('ipgame_name') || sessionStorage.getItem('ipgame_name') || 'Kasir';

    const { error } = await supabase.from('pengajuan_belanja').insert([
      {
        produk_id: ajukanProdukId !== 'custom' ? Number(ajukanProdukId) : null,
        nama_barang: ajukanNama.trim(),
        kategori: ajukanKategori,
        jumlah_diminta: Number(ajukanJumlah),
        estimasi_biaya: Number(ajukanBiaya || 0),
        catatan: ajukanCatatan.trim() || null,
        diajukan_oleh: namaKasir,
        status: 'menunggu',
      },
    ]);

    setSubmitting(false);
    if (error) {
      alert('Gagal mengirim pengajuan: ' + error.message);
    } else {
      setAjukanProdukId('custom');
      setSearchProdukQuery('');
      setDropdownOpen(false);
      setAjukanNama('');
      setAjukanKategori('Food');
      setAjukanJumlah(10);
      setAjukanBiaya('');
      setAjukanCatatan('');
      onRefresh();
    }
  };

  const filteredProdukDropdown = produk.filter((p) => {
    const q = searchProdukQuery.toLowerCase().trim();
    if (!q) return true;
    return p.nama_barang.toLowerCase().includes(q) || p.kategori.toLowerCase().includes(q);
  });

  const selectedProdukObj =
    ajukanProdukId !== 'custom' ? produk.find((p) => p.id === Number(ajukanProdukId)) : null;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Kiri: Sisa Stok F&B */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2.5">
            <div className="p-2 bg-amber-50 rounded-lg">
              <Package className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Sisa Stok Food & Drink Saat Ini</h2>
              <p className="text-xs text-slate-500">
                Pantau sisa stok harian dan ajukan restock ke Owner jika menipis
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
                <tr>
                  <th className="px-4 py-3">Nama Produk</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Sisa Stok</th>
                  <th className="px-4 py-3 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {produk.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {p.nama_barang}
                      <div className="text-[11px] font-normal text-slate-400">
                        Jual: {formatRp(p.harga_jual)}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          p.kategori.toLowerCase() === 'drink'
                            ? 'bg-sky-50 text-sky-700'
                            : 'bg-orange-50 text-orange-700'
                        }`}
                      >
                        {p.kategori}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          p.stok === 0
                            ? 'bg-rose-100 text-rose-700'
                            : p.stok <= 5
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {p.stok === 0 ? 'HABIS (0)' : `${p.stok} pcs`}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleQuickAjukan(p)}
                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-semibold transition"
                      >
                        + Ajukan Belanja
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Kanan: Form Pengajuan Belanja dengan Searchable Dropdown */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs p-5 h-fit">
          <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
            <div className="p-2 bg-indigo-50 rounded-lg">
              <ClipboardList className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Form Pengajuan Belanja</h2>
              <p className="text-xs text-slate-500">Kirim kebutuhan belanja stok ke Owner</p>
            </div>
          </div>

          <form onSubmit={handleKirimPengajuan} className="space-y-4">
            {/* Searchable Dropdown Pilih Produk / Barang Baru */}
            <div className="relative">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Cari Produk Terdaftar (atau Ajukan Barang Baru)
              </label>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Ketik nama produk atau klik untuk memilih..."
                  value={searchProdukQuery}
                  onFocus={() => setDropdownOpen(true)}
                  onChange={(e) => {
                    setSearchProdukQuery(e.target.value);
                    setAjukanProdukId('custom');
                    setDropdownOpen(true);
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-16 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                />

                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {(searchProdukQuery || ajukanProdukId !== 'custom') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchProdukQuery('');
                        setAjukanProdukId('custom');
                        setAjukanNama('');
                        setDropdownOpen(true);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-700"
                      title="Reset pilihan"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    className="p-1 text-slate-400 hover:text-slate-700"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Badge status pilihan saat ini */}
              {!dropdownOpen && (
                <div className="mt-1.5 px-3 py-1.5 bg-indigo-50/70 border border-indigo-200/80 rounded-lg text-xs text-indigo-900 flex items-center justify-between">
                  {selectedProdukObj ? (
                    <>
                      <span>
                        Restock Produk: <b>{selectedProdukObj.nama_barang}</b>
                      </span>
                      <span className="font-semibold">Sisa Stok: {selectedProdukObj.stok}</span>
                    </>
                  ) : (
                    <span className="text-slate-600">
                      Mode: <b>Barang Baru / Input Manual</b>
                    </span>
                  )}
                </div>
              )}

              {/* Daftar hasil pencarian dropdown */}
              {dropdownOpen && (
                <div className="mt-1.5 max-h-52 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg divide-y divide-slate-100 z-20">
                  {/* Opsi Barang Baru / Manual */}
                  <button
                    type="button"
                    onClick={() => handlePilihProdukAjukan('custom')}
                    className={`w-full text-left px-3.5 py-2.5 text-xs flex items-center gap-2 transition ${
                      ajukanProdukId === 'custom'
                        ? 'bg-indigo-50 text-indigo-800 font-bold'
                        : 'hover:bg-slate-50 text-indigo-600 font-semibold'
                    }`}
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" />
                    <span>-- Ajukan Barang Baru / Manual --</span>
                  </button>

                  {filteredProdukDropdown.length === 0 ? (
                    <div className="px-3.5 py-4 text-xs text-slate-400 text-center">
                      Produk &ldquo;{searchProdukQuery}&rdquo; tidak ada di daftar. Anda tetap bisa
                      mengajukannya sebagai <b>Barang Baru</b> di kolom Nama Barang di bawah.
                    </div>
                  ) : (
                    filteredProdukDropdown.map((p) => {
                      const isSelected = ajukanProdukId === String(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handlePilihProdukAjukan(String(p.id))}
                          className={`w-full text-left px-3.5 py-2.5 text-xs flex items-center justify-between transition ${
                            isSelected
                              ? 'bg-indigo-50 text-indigo-900 font-semibold'
                              : 'hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <div>
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold mr-1.5 ${
                                p.kategori.toLowerCase() === 'drink'
                                  ? 'bg-sky-50 text-sky-700'
                                  : 'bg-orange-50 text-orange-700'
                              }`}
                            >
                              {p.kategori}
                            </span>
                            <span className="font-semibold">{p.nama_barang}</span>
                          </div>
                          <span
                            className={`shrink-0 ml-2 font-semibold ${
                              p.stok === 0
                                ? 'text-rose-600'
                                : p.stok <= 5
                                ? 'text-amber-600'
                                : 'text-slate-500'
                            }`}
                          >
                            Sisa: {p.stok} pcs
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Nama Barang
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Indomie Goreng 1 Dus"
                value={ajukanNama}
                onChange={(e) => setAjukanNama(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Kategori</label>
                <select
                  value={ajukanKategori}
                  onChange={(e) => setAjukanKategori(e.target.value as 'Food' | 'Drink')}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Food">Food</option>
                  <option value="Drink">Drink</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Jumlah (pcs)
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={ajukanJumlah}
                  onChange={(e) => setAjukanJumlah(Number(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Estimasi Biaya Belanja (Rp)
              </label>
              <input
                type="number"
                required
                min={0}
                placeholder="115000"
                value={ajukanBiaya}
                onChange={(e) => setAjukanBiaya(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                placeholder="Keterangan tambahan"
                value={ajukanCatatan}
                onChange={(e) => setAjukanCatatan(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Mengirim...' : 'Kirim Pengajuan ke Owner'}
            </button>
          </form>
        </div>
      </div>

      {/* Riwayat Pengajuan */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">Riwayat & Status Persetujuan Owner</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
              <tr>
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-5 py-3">Barang</th>
                <th className="px-5 py-3">Kategori</th>
                <th className="px-5 py-3">Jumlah</th>
                <th className="px-5 py-3">Estimasi Biaya</th>
                <th className="px-5 py-3 text-center">Status Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pengajuanList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    Belum ada riwayat pengajuan belanja.
                  </td>
                </tr>
              ) : (
                pengajuanList.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {new Date(item.tanggal_pengajuan).toLocaleString('id-ID')}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">{item.nama_barang}</td>
                    <td className="px-5 py-3 text-slate-600">{item.kategori}</td>
                    <td className="px-5 py-3 font-semibold">+{item.jumlah_diminta} pcs</td>
                    <td className="px-5 py-3 font-semibold">{formatRp(item.estimasi_biaya)}</td>
                    <td className="px-5 py-3 text-center">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                          item.status === 'disetujui'
                            ? 'bg-emerald-100 text-emerald-700'
                            : item.status === 'ditolak'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.status}
                      </span>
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