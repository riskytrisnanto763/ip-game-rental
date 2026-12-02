'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

const PIN_KASIR = '1111';
const PIN_OWNER = '9999';

export default function LoginPage() {
  const router = useRouter();
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === PIN_KASIR) {
      sessionStorage.setItem('ps_ops_role', 'kasir');
      router.push('/kasir');
    } else if (pinInput === PIN_OWNER) {
      sessionStorage.setItem('ps_ops_role', 'owner');
      router.push('/owner');
    } else {
      setPinError('PIN salah! Gunakan PIN Kasir atau PIN Owner.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="bg-indigo-600/20 text-indigo-400 p-3 rounded-2xl mb-3">
            <Lock className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold">IP Game Rental Ops</h1>
          <p className="text-xs text-slate-400 mt-1">
            Masukkan PIN Kasir atau PIN Owner untuk masuk ke dashboard
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="Masukkan PIN..."
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full text-center tracking-widest text-xl font-bold bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-4 py-3 outline-none"
              autoFocus
              required
            />
            {pinError && <p className="text-xs text-rose-400 text-center mt-2">{pinError}</p>}
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition"
          >
            Masuk Sistem
          </button>
        </form>
      </div>
    </div>
  );
}