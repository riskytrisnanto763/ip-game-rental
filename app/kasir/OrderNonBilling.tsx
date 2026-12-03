'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ProdukStok } from './BillingGrid';
import {
  Coffee,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  ShoppingCart,
  User,
  Search,
  X,
} from 'lucide-react';

interface KeranjangItem {
  produk: ProdukStok;
  qty: number;
}

interface OrderNonBillingProps {
  produk: ProdukStok[];
  onRefresh: () => void;
}

const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);

export default function OrderNonBilling({ produk, onRefresh }: OrderNonBillingProps) {
  const [filterKategori, setFilterKategori] = useState<'Semua' | 'Food' | 'Drink'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [keranjang, setKeranjang] = useState<KeranjangItem[]>([]);
  const [namaPembeli, setNamaPembeli] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const tambahKeKeranjang = (item: ProdukStok) => {
    if (item.stok <= 0) return;

    setKeranjang((prev) => {
      const existing = prev.find((k) => k.produk.id === item.id);
      if (existing) {
        if (existing.qty >= item.stok) {
          alert(`Stok maksimal ${item.nama_barang} hanya ${item.stok} pcs.`);
          return prev;
        }
        return prev.map((k) => (k.produk.id === item.id ? { ...k, qty: k.qty + 1 } : k));
      }
      return [...prev, { produk: item, qty: 1 }];
    });
  };

  const ubahQty = (produkId: number, delta: number) => {
    setKeranjang((prev) =>
      prev
        .map((k) => {
          if (k.produk.id !== produkId) return k;
          const nextQty = k.qty + delta;
          if (nextQty > k.produk.stok) {
            alert(`Stok maksimal ${k.produk.nama_barang} hanya ${k.produk.stok} pcs.`);
            return k;
          }
          return { ...k, qty: nextQty };
        })
        .filter((k) => k.qty > 0)
    );
  };

  const hapusDariKeranjang = (produkId: number) => {
    setKeranjang((prev) => prev.filter((k) => k.produk.id !== produkId));
  };

  const totalBayar = keranjang.reduce((sum, k) => sum + k.produk.harga_jual * k.qty, 0);

  const handleCheckoutNonBilling = async () => {
    if (keranjang.length === 0) return;

    const ringkasan = keranjang
      .map((k) => `- ${k.produk.nama_barang} (${k.qty}x): ${formatRp(k.produk.harga_jual * k.qty)}`)
      .join('\n');

    const konfirmasi = confirm(
      `=== STRUK PENJUALAN F&B NON-BILLING ===\n` +
        `Pembeli: ${namaPembeli.trim() || 'Umum / Takeaway'}\n\n` +
        `${ringkasan}\n\n` +
        `TOTAL BAYAR: ${formatRp(totalBayar)}\n\n` +
        `Selesaikan pembayaran dan potong stok?`
    );

    if (!konfirmasi) return;
    setSubmitting(true);

    for (const item of keranjang) {
      await supabase
        .from('produk_stok')
        .update({ stok: Math.max(0, item.produk.stok - item.qty) })
        .eq('id', item.produk.id);
    }

    const teksItem = keranjang.map((k) => `${k.produk.nama_barang} x${k.qty}`).join(', ');
    const labelPembeli = namaPembeli.trim() ? ` (${namaPembeli.trim()})` : ' (Umum)';

    const { error } = await supabase.from('transaksi_keuangan').insert([
      {
        unit_id: null,
        jenis: 'pemasukan_fnb',
        keterangan: `F&B Non-Billing${labelPembeli}: ${teksItem}`,
        nominal: totalBayar,
      },
    ]);

    setSubmitting(false);
    if (error) {
      alert('Gagal menyimpan transaksi: ' + error.message);
    } else {
      setKeranjang([]);
      setNamaPembeli('');
      onRefresh();
    }
  };

  const produkTampil = produk.filter((p) => {
    const cocokKategori =
      filterKategori === 'Semua'
        ? true
        : p.kategori.toLowerCase() === filterKategori.toLowerCase();
    const cocokSearch = p.nama_barang.toLowerCase().includes(searchQuery.toLowerCase().trim());
    return cocokKategori && cocokSearch;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 space-y-4">
        <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Menu Food & Drink
              </h2>
              <p className="text-xs text-slate-500">
                Cari atau klik item untuk melayani pembelian langsung
              </p>
            </div>

            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              {(['Semua', 'Food', 'Drink'] as const).map((kat) => (
                <button
                  key={kat}
                  onClick={() => setFilterKategori(kat)}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    filterKategori === kat
                      ? 'bg-white text-amber-600 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {kat}
                </button>
              ))}
            </div>
          </div>

          {/* Input Search Menu */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari nama makanan atau minuman (contoh: Indomie, Es Teh)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-9 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-700 absolute right-3 top-1/2 -translate-y-1/2"
                title="Hapus pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {produkTampil.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl py-12 text-center text-slate-400 text-sm">
            Menu &ldquo;{searchQuery}&rdquo; tidak ditemukan pada kategori {filterKategori}.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {produkTampil.map((item) => {
              const habis = item.stok <= 0;
              const inCart = keranjang.find((k) => k.produk.id === item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={habis}
                  onClick={() => tambahKeKeranjang(item)}
                  className={`text-left p-4 rounded-2xl border transition flex items-center justify-between ${
                    habis
                      ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed'
                      : inCart
                      ? 'bg-amber-50/60 border-amber-400 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-amber-300 hover:shadow-xs'
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-1 ${
                        item.kategori.toLowerCase() === 'drink'
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-orange-50 text-orange-700'
                      }`}
                    >
                      {item.kategori}
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm">{item.nama_barang}</h3>
                    <p className="text-xs font-semibold text-amber-700 mt-0.5">
                      {formatRp(item.harga_jual)}
                    </p>
                  </div>

                  <div className="text-right">
                    <span
                      className={`block text-[11px] font-semibold mb-1.5 ${
                        habis ? 'text-rose-600' : 'text-slate-500'
                      }`}
                    >
                      {habis ? 'Habis' : `Stok: ${item.stok}`}
                    </span>
                    {!habis && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-semibold">
                        <Plus className="w-3.5 h-3.5" /> {inCart ? `(${inCart.qty})` : 'Pilih'}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-xs p-5 flex flex-col justify-between h-fit sticky top-24">
        <div>
          <div className="flex items-center gap-2.5 pb-4 mb-4 border-b border-slate-100">
            <div className="p-2 bg-amber-100 rounded-lg">
              <ShoppingCart className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Keranjang Non-Billing</h3>
              <p className="text-xs text-slate-500">Pembayaran tunai langsung</p>
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Nama Pembeli / Keterangan (Opsional)
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Contoh: Pengunjung Nonton / Takeaway"
                value={namaPembeli}
                onChange={(e) => setNamaPembeli(e.target.value)}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {keranjang.length === 0 ? (
            <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
              <Coffee className="w-7 h-7 mx-auto mb-2 text-slate-300" />
              Pilih makanan atau minuman di sebelah kiri
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {keranjang.map((k) => (
                <div
                  key={k.produk.id}
                  className="flex items-center justify-between bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs"
                >
                  <div className="pr-2">
                    <p className="font-bold text-slate-900">{k.produk.nama_barang}</p>
                    <p className="text-slate-500">
                      {formatRp(k.produk.harga_jual)} x {k.qty} ={' '}
                      <b className="text-amber-700">{formatRp(k.produk.harga_jual * k.qty)}</b>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => ubahQty(k.produk.id, -1)}
                      className="p-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg text-slate-700"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center font-bold text-slate-900">{k.qty}</span>
                    <button
                      type="button"
                      onClick={() => ubahQty(k.produk.id, 1)}
                      className="p-1 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg text-slate-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => hapusDariKeranjang(k.produk.id)}
                      className="p-1 text-rose-500 hover:text-rose-700 ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Pembayaran:</span>
            <span className="text-xl font-extrabold text-slate-900">{formatRp(totalBayar)}</span>
          </div>

          <button
            type="button"
            disabled={keranjang.length === 0 || submitting}
            onClick={handleCheckoutNonBilling}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Memproses...' : 'Bayar & Simpan Transaksi'}
          </button>
        </div>
      </div>
    </div>
  );
}