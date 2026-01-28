
import React, { useState } from 'react';
import { User } from '../types';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isAdminMode, setIsAdminMode] = useState(false);

  const ADMIN_PASSWORD = 'admin123'; // Kata laluan demo

  const simulateLogin = (provider: User['provider']) => {
    setError('');
    onLogin({
      id: Math.random().toString(36).substr(2, 9),
      name: isAdminMode ? 'Administrator' : (provider === 'email' ? email.split('@')[0] : `Pelawat ${provider}`),
      email: provider === 'email' ? email : `user@${provider}.com`,
      role: isAdminMode ? 'admin' : 'visitor',
      provider: provider,
      avatar: `https://ui-avatars.com/api/?name=${isAdminMode ? 'Admin' : 'User'}&background=${isAdminMode ? '334155' : 'f59e0b'}&color=fff`
    });
  };

  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (password === ADMIN_PASSWORD) {
      simulateLogin('system');
    } else {
      setError('Kata laluan admin salah. Sila cuba lagi.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-100">
        <div className={`${isAdminMode ? 'bg-slate-800' : 'bg-slate-900'} p-8 text-center text-white transition-colors duration-500`}>
          <div className={`w-16 h-16 ${isAdminMode ? 'bg-slate-600' : 'bg-amber-500 text-slate-900'} rounded-2xl flex items-center justify-center font-bold text-3xl mx-auto mb-4 shadow-lg`}>
            {isAdminMode ? 'A' : 'P'}
          </div>
          <h1 className="text-xl font-bold uppercase tracking-wider">
            {isAdminMode ? 'Portal Pentadbir (Admin)' : 'E-PERJUMPAAN'}
          </h1>
          <p className="text-slate-400 text-sm mt-1 uppercase">Penjara Pulau Pinang</p>
        </div>

        <div className="p-8 space-y-6">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button 
              onClick={() => {
                setIsAdminMode(false);
                setError('');
              }}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${!isAdminMode ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}
            >
              Pelawat
            </button>
            <button 
              onClick={() => {
                setIsAdminMode(true);
                setError('');
              }}
              className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${isAdminMode ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500'}`}
            >
              Admin
            </button>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-xl text-xs font-bold border border-red-100 animate-in fade-in slide-in-from-top-1">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {!isAdminMode ? (
              <div className="space-y-4">
                <button 
                  onClick={() => simulateLogin('google')}
                  className="w-full flex items-center justify-center space-x-3 py-3 px-4 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all font-medium text-slate-700"
                >
                  <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" alt="Google" />
                  <span>Teruskan dengan Google</span>
                </button>
                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-400">Atau</span></div>
                </div>
                <input 
                  type="email" 
                  placeholder="Alamat Emel" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500 transition-all"
                />
                <button 
                  onClick={() => simulateLogin('email')}
                  disabled={!email.includes('@')}
                  className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all disabled:opacity-50"
                >
                  Log Masuk Pelawat
                </button>
              </div>
            ) : (
              <form onSubmit={handleAdminLogin} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Kata Laluan Pentadbir</label>
                  <input 
                    type="password" 
                    placeholder="Sila masukkan kata laluan" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-slate-800 transition-all"
                    autoFocus
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-3 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition-all"
                >
                  Log Masuk Admin
                </button>
                <p className="text-[10px] text-center text-slate-400 italic">Kata laluan demo: admin123</p>
              </form>
            )}
          </div>
        </div>

        <div className="p-6 bg-slate-50 text-center border-t border-slate-100">
          <p className="text-[10px] text-slate-500">Akses ini dihadkan kepada kakitangan Penjara Pulau Pinang sahaja.</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
