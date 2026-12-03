'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

export interface ProdukOwner {
  id: number;
  nama_barang: string;
  kategori: string;
  harga_jual: number;
  stok: number;
}

interface KelolaProdukProps {
  produk: ProdukOwner[];
  onRefresh: () => void;
}

const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);

export default function KelolaProduk({ produk, onRefresh }: KelolaProdukProps) {
  const [editProdukId, setEditProdukId] = useState<number | null>(null);
  const [namaBarang, setNamaBarang] = useState('');
  const [kategoriBarang, setKategoriBarang] = useState<'Food' | 'Drink'>('Food');
  const [hargaJual, setHargaJual] = useState('');
  const [stokBarang, setStokBarang] = useState('');

  const handleSimpanProduk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaBarang || !hargaJual) return;

    const payload = {
      nama_barang: namaBarang.trim(),
      kategori: kategoriBarang,
      harga_jual: Number(hargaJual),
      stok: Number(stokBarang || 0),
    };

    const { error } = editProdukId
      ? await supabase.from('produk_stok').update(payload).eq('id', editProdukId)
      : await supabase.from('produk_stok').insert([payload]);

    if (error) alert('Gagal menyimpan produk: ' + error.message);
    else {
      setEditProdukId(null);
      setNamaBarang('');
      setKategoriBarang('Food');
      setHargaJual('');
      setStokBarang('');
      onRefresh();
    }
  };

  const handleEditProdukClick = (p: ProdukOwner) => {
    setEditProdukId(p.id);
    setNamaBarang(p.nama_barang);
    setKategoriBarang(p.kategori.toLowerCase() === 'drink' ? 'Drink' : 'Food');
    setHargaJual(String(p.harga_jual));
    setStokBarang(String(p.stok));
  };

  const handleHapusProduk = async (id: number) => {
    if (!confirm('Yakin ingin menghapus produk ini?')) return;
    const { error } = await supabase.from('produk_stok').delete().eq('id', id);
    if (error) alert('Gagal menghapus produk: ' + error.message);
    else onRefresh();
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSimpanProduk}
        className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Nama Makanan / Minuman
          </label>
          <input
            type="text"
            required
            placeholder="Contoh: Kopi Good Day"
            value={namaBarang}
            onChange={(e) => setNamaBarang(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div className="w-40">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Kategori</label>
          <select
            value={kategoriBarang}
            onChange={(e) => setKategoriBarang(e.target.value as 'Food' | 'Drink')}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
          >
            <option value="Food">Food</option>
            <option value="Drink">Drink</option>
          </select>
        </div>
        <div className="w-40">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Harga Jual (Rp)
          </label>
          <input
            type="number"
            required
            min={500}
            placeholder="5000"
            value={hargaJual}
            onChange={(e) => setHargaJual(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div className="w-32">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Stok</label>
          <input
            type="number"
            required
            min={0}
            placeholder="25"
            value={stokBarang}
            onChange={(e) => setStokBarang(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            {editProdukId ? 'Simpan Perubahan' : 'Tambah Produk'}
          </button>
          {editProdukId && (
            <button
              type="button"
              onClick={() => {
                setEditProdukId(null);
                setNamaBarang('');
                setKategoriBarang('Food');
                setHargaJual('');
                setStokBarang('');
              }}
              className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase font-bold">
              <tr>
                <th className="px-5 py-3.5">Nama Produk</th>
                <th className="px-5 py-3.5">Kategori</th>
                <th className="px-5 py-3.5">Harga Jual</th>
                <th className="px-5 py-3.5">Sisa Stok</th>
                <th className="px-5 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {produk.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-bold text-slate-900">{p.nama_barang}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        p.kategori.toLowerCase() === 'drink'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-orange-50 text-orange-700'
                      }`}
                    >
                      {p.kategori}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-amber-700">
                    {formatRp(p.harga_jual)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        p.stok <= 5
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {p.stok} pcs
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center space-x-2">
                    <button
                      onClick={() => handleEditProdukClick(p)}
                      className="text-amber-600 hover:text-amber-700 p-1"
                    >
                      <Pencil className="w-4 h-4 inline" />
                    </button>
                    <button
                      onClick={() => handleHapusProduk(p.id)}
                      className="text-rose-500 hover:text-rose-700 p-1"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}