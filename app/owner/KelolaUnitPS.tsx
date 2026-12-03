'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

export interface UnitPSOwner {
  id: number;
  nama_unit: string;
  tipe_konsol: string;
  tarif_per_jam: number;
  status: string;
}

interface KelolaUnitPSProps {
  units: UnitPSOwner[];
  onRefresh: () => void;
}

const formatRp = (angka: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(angka);

export default function KelolaUnitPS({ units, onRefresh }: KelolaUnitPSProps) {
  const [editUnitId, setEditUnitId] = useState<number | null>(null);
  const [namaUnit, setNamaUnit] = useState('');
  const [tipeKonsol, setTipeKonsol] = useState('PS4 Slim');
  const [tarifPerJam, setTarifPerJam] = useState('');

  const handleSimpanUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaUnit || !tarifPerJam) return;

    const payload = {
      nama_unit: namaUnit.trim(),
      tipe_konsol: tipeKonsol,
      tarif_per_jam: Number(tarifPerJam),
    };

    const { error } = editUnitId
      ? await supabase.from('units_ps').update(payload).eq('id', editUnitId)
      : await supabase.from('units_ps').insert([{ ...payload, status: 'kosong', durasi_paket_jam: 0 }]);

    if (error) alert('Gagal menyimpan unit: ' + error.message);
    else {
      setEditUnitId(null);
      setNamaUnit('');
      setTipeKonsol('PS4 Slim');
      setTarifPerJam('');
      onRefresh();
    }
  };

  const handleEditUnitClick = (u: UnitPSOwner) => {
    setEditUnitId(u.id);
    setNamaUnit(u.nama_unit);
    setTipeKonsol(u.tipe_konsol);
    setTarifPerJam(String(u.tarif_per_jam));
  };

  const handleHapusUnit = async (id: number) => {
    if (!confirm('Yakin ingin menghapus unit PS ini?')) return;
    const { error } = await supabase.from('units_ps').delete().eq('id', id);
    if (error) alert('Gagal menghapus unit: ' + error.message);
    else onRefresh();
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSimpanUnit}
        className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[180px]">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Nama Unit / TV</label>
          <input
            type="text"
            required
            placeholder="Contoh: TV 4 atau VIP 2"
            value={namaUnit}
            onChange={(e) => setNamaUnit(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="w-44">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Tipe Konsol</label>
          <select
            value={tipeKonsol}
            onChange={(e) => setTipeKonsol(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
          >
            <option value="PS3">PS3</option>
            <option value="PS4 Slim">PS4 Slim</option>
            <option value="PS4 Pro">PS4 Pro</option>
            <option value="PS5">PS5</option>
          </select>
        </div>
        <div className="w-44">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">
            Tarif per Jam (Rp)
          </label>
          <input
            type="number"
            required
            min={1000}
            placeholder="6000"
            value={tarifPerJam}
            onChange={(e) => setTarifPerJam(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            {editUnitId ? 'Simpan Perubahan' : 'Tambah Unit'}
          </button>
          {editUnitId && (
            <button
              type="button"
              onClick={() => {
                setEditUnitId(null);
                setNamaUnit('');
                setTarifPerJam('');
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
                <th className="px-5 py-3.5">No. Billing</th>
                <th className="px-5 py-3.5">Nama Unit</th>
                <th className="px-5 py-3.5">Tipe Konsol</th>
                <th className="px-5 py-3.5">Tarif / Jam</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {units.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-mono font-semibold text-indigo-600">#{u.id}</td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">{u.nama_unit}</td>
                  <td className="px-5 py-3.5 text-slate-700">{u.tipe_konsol}</td>
                  <td className="px-5 py-3.5 font-semibold text-emerald-600">
                    {formatRp(u.tarif_per_jam)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        u.status === 'main'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {u.status === 'main' ? 'Belum Lunas' : 'Kosong'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-center space-x-2">
                    <button
                      onClick={() => handleEditUnitClick(u)}
                      className="text-amber-600 hover:text-amber-700 p-1"
                    >
                      <Pencil className="w-4 h-4 inline" />
                    </button>
                    <button
                      onClick={() => handleHapusUnit(u.id)}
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