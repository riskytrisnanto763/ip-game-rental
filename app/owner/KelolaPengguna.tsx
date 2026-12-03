'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Pencil, Trash2, X } from 'lucide-react';

export interface PenggunaOwner {
  id: number;
  nama: string;
  peran: string;
  pin_akses: string;
}

interface KelolaPenggunaProps {
  penggunaList: PenggunaOwner[];
  onRefresh: () => void;
}

export default function KelolaPengguna({ penggunaList, onRefresh }: KelolaPenggunaProps) {
  const [editUserId, setEditUserId] = useState<number | null>(null);
  const [namaUser, setNamaUser] = useState('');
  const [peranUser, setPeranUser] = useState<'kasir' | 'owner'>('kasir');
  const [pinUser, setPinUser] = useState('');

  const handleSimpanPengguna = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaUser || !pinUser) return;

    const payload = {
      nama: namaUser.trim(),
      peran: peranUser,
      pin_akses: pinUser.trim(),
    };

    const { error } = editUserId
      ? await supabase.from('pengguna').update(payload).eq('id', editUserId)
      : await supabase.from('pengguna').insert([payload]);

    if (error) alert('Gagal menyimpan pengguna: ' + error.message);
    else {
      setEditUserId(null);
      setNamaUser('');
      setPeranUser('kasir');
      setPinUser('');
      onRefresh();
    }
  };

  const handleEditUserClick = (usr: PenggunaOwner) => {
    setEditUserId(usr.id);
    setNamaUser(usr.nama);
    setPeranUser(usr.peran === 'owner' ? 'owner' : 'kasir');
    setPinUser(usr.pin_akses);
  };

  const handleHapusPengguna = async (id: number) => {
    if (!confirm('Hapus pengguna ini?')) return;
    const { error } = await supabase.from('pengguna').delete().eq('id', id);
    if (error) alert('Gagal menghapus pengguna: ' + error.message);
    else onRefresh();
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSimpanPengguna}
        className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs flex flex-wrap items-end gap-4"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Nama Pengguna</label>
          <input
            type="text"
            required
            placeholder="Contoh: Kasir Shift Malam"
            value={namaUser}
            onChange={(e) => setNamaUser(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div className="w-40">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Peran (Role)</label>
          <select
            value={peranUser}
            onChange={(e) => setPeranUser(e.target.value as 'kasir' | 'owner')}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-none"
          >
            <option value="kasir">Kasir</option>
            <option value="owner">Owner</option>
          </select>
        </div>
        <div className="w-40">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">PIN Akses</label>
          <input
            type="text"
            required
            maxLength={10}
            placeholder="1234"
            value={pinUser}
            onChange={(e) => setPinUser(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:bg-white focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            {editUserId ? 'Simpan Perubahan' : 'Tambah Pengguna'}
          </button>
          {editUserId && (
            <button
              type="button"
              onClick={() => {
                setEditUserId(null);
                setNamaUser('');
                setPinUser('');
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
                <th className="px-5 py-3.5">Nama</th>
                <th className="px-5 py-3.5">Peran</th>
                <th className="px-5 py-3.5">PIN Akses</th>
                <th className="px-5 py-3.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {penggunaList.map((usr) => (
                <tr key={usr.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-bold text-slate-900">{usr.nama}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full uppercase text-xs font-bold ${
                        usr.peran === 'owner'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-indigo-100 text-indigo-700'
                      }`}
                    >
                      {usr.peran}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-slate-700">{usr.pin_akses}</td>
                  <td className="px-5 py-3.5 text-center space-x-2">
                    <button
                      onClick={() => handleEditUserClick(usr)}
                      className="text-amber-600 hover:text-amber-700 p-1"
                    >
                      <Pencil className="w-4 h-4 inline" />
                    </button>
                    <button
                      onClick={() => handleHapusPengguna(usr.id)}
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