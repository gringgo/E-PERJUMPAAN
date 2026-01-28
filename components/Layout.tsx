
import React from 'react';
import { AppView, User } from '../types';
import { Icons } from '../constants';

const LogoutIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15M12 9l-3 3m0 0 3 3m-3-3h12.75" />
  </svg>
);

const DatabaseIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0v3.75" />
  </svg>
);

interface LayoutProps {
  children: React.ReactNode;
  currentView: AppView;
  setView: (view: AppView) => void;
  onLogout: () => void;
  user: User;
}

const Layout: React.FC<LayoutProps> = ({ children, currentView, setView, onLogout, user }) => {
  const isAdmin = user?.role === 'admin';

  const handleLogoutClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onLogout();
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC] overflow-x-hidden">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-72 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white shadow-2xl flex-shrink-0 relative z-50">
        <div className="p-8 flex-1 overflow-y-auto scrollbar-hide">
          {/* Brand Logo Section */}
          <div className="flex items-center space-x-4 mb-12 group cursor-pointer" onClick={() => setView('home')}>
            <div className="relative">
              <div className="absolute -inset-1 bg-amber-500 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-300"></div>
              <div className="relative w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center font-black text-2xl text-slate-900 shadow-xl shadow-amber-500/20 transform group-hover:scale-105 transition-transform">
                E
              </div>
            </div>
            <div>
              <h1 className="text-sm font-black leading-none uppercase tracking-tighter text-white">E-PERJUMPAAN</h1>
              <p className="text-[10px] text-amber-500/80 uppercase tracking-[0.2em] font-bold mt-1">PENJARA PP</p>
            </div>
          </div>
          
          {/* Navigation Sections */}
          <div className="space-y-8">
            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 px-4">Menu Utama</p>
              <nav className="space-y-1">
                <NavItem 
                  active={currentView === 'home'} 
                  onClick={() => setView('home')} 
                  icon={<Icons.Home />} 
                  label="Halaman Utama" 
                />
                {!isAdmin && (
                  <NavItem 
                    active={currentView === 'book'} 
                    onClick={() => setView('book')} 
                    icon={<Icons.Calendar />} 
                    label="Tempah Perjumpaan" 
                  />
                )}
                <NavItem 
                  active={currentView === 'status'} 
                  onClick={() => setView('status')} 
                  icon={<Icons.Clipboard />} 
                  label={isAdmin ? "Urus Tempahan" : "Status Tempahan"} 
                />
              </nav>
            </div>

            {isAdmin && (
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 px-4">Pentadbiran</p>
                <nav className="space-y-1">
                  <NavItem 
                    active={currentView === 'slots'} 
                    onClick={() => setView('slots')} 
                    icon={<Icons.Settings />} 
                    label="Urus Slot Masa" 
                  />
                  <NavItem 
                    active={currentView === 'maintenance'} 
                    onClick={() => setView('maintenance')} 
                    icon={<DatabaseIcon className="w-6 h-6" />} 
                    label="Senggaraan Data" 
                  />
                </nav>
              </div>
            )}

            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 px-4">Bantuan & Info</p>
              <nav className="space-y-1">
                <NavItem 
                  active={currentView === 'rules'} 
                  onClick={() => setView('rules')} 
                  icon={<Icons.Clipboard />} 
                  label="Peraturan Lawatan" 
                />
                <NavItem 
                  active={currentView === 'assistant'} 
                  onClick={() => setView('assistant')} 
                  icon={<Icons.Chat />} 
                  label="Pembantu AI" 
                />
              </nav>
            </div>
          </div>
        </div>
        
        {/* User Profile & Logout Section */}
        <div className="p-6 mt-auto">
          <div className="bg-slate-800/40 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-4 mb-4">
            <div className="flex items-center space-x-3 mb-4">
              <img src={user?.avatar} className="w-10 h-10 rounded-xl border-2 border-slate-600 shadow-sm" alt="Profile" />
              <div className="overflow-hidden">
                <p className="text-xs font-black text-white truncate">{user?.name}</p>
                <p className="text-[9px] font-bold text-amber-500 uppercase tracking-tighter">{user?.role}</p>
              </div>
            </div>
            <button 
              type="button"
              onClick={handleLogoutClick}
              className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white transition-all duration-300 group cursor-pointer"
            >
              <LogoutIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              <span className="text-[10px] font-black uppercase tracking-widest">Log Keluar</span>
            </button>
          </div>
          <p className="text-[8px] text-slate-600 text-center uppercase tracking-[0.3em] font-bold opacity-50">Versi 1.2 Stable</p>
        </div>
      </aside>

      {/* Mobile Nav Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-slate-900 text-white sticky top-0 z-[100] shadow-xl">
        <div className="flex items-center space-x-3" onClick={() => setView('home')}>
          <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center font-black text-slate-900 text-lg shadow-lg shadow-amber-500/20">E</div>
          <div>
            <span className="font-black text-xs uppercase tracking-tighter text-white block">E-PERJUMPAAN</span>
            <span className="text-[8px] text-amber-500 font-bold uppercase tracking-widest">PENJARA PP</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center px-3 py-1.5 bg-slate-800 rounded-xl border border-slate-700">
            <img src={user?.avatar} className="w-6 h-6 rounded-lg mr-2" alt="Avatar" />
            <span className="text-[10px] font-black text-slate-300 uppercase truncate max-w-[80px]">{user?.name}</span>
          </div>
          <button 
            type="button" 
            onClick={handleLogoutClick} 
            className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 active:scale-90 transition-all cursor-pointer"
            aria-label="Log Keluar"
          >
             <LogoutIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col pb-24 md:pb-0 overflow-hidden relative">
        <header className="hidden md:flex bg-white/80 backdrop-blur-md h-20 border-b border-slate-200 px-10 items-center justify-between shadow-sm sticky top-0 z-40">
          <div className="flex items-center gap-4">
             <div className={`w-3 h-3 rounded-full ${isAdmin ? 'bg-blue-500 shadow-blue-500/50' : 'bg-amber-500 shadow-amber-500/50'} shadow-lg animate-pulse`}></div>
             <div className="h-6 w-px bg-slate-200"></div>
             <h2 className="text-slate-800 font-black text-[11px] uppercase tracking-[0.2em] truncate">
                {currentView === 'home' ? 'Halaman Utama' : 
                 currentView === 'slots' ? 'Pengurusan Slot Masa' :
                 currentView === 'maintenance' ? 'Pusat Kawalan Data' :
                 currentView === 'assistant' ? 'Pembantu AI Perjumpaan' :
                 currentView === 'rules' ? 'Etika & Peraturan Lawatan' :
                 currentView === 'status' ? (isAdmin ? 'Pengurusan Tempahan' : 'Status Permohonan') :
                 currentView.replace('-', ' ')}
             </h2>
          </div>
          
          <div className="flex items-center space-x-6">
            <div className="hidden lg:flex flex-col text-right">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Status Sistem</span>
              <span className="text-[9px] font-bold text-green-500 uppercase flex items-center justify-end gap-1">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Bersedia
              </span>
            </div>
            <div className="h-10 w-px bg-slate-100"></div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[11px] font-black text-slate-900 uppercase leading-none">{user?.name}</p>
                <p className="text-[9px] font-bold text-amber-600 uppercase tracking-tighter mt-1">{user?.role === 'admin' ? 'Pentadbir Utama' : 'Pelawat Berdaftar'}</p>
              </div>
              <img src={user?.avatar} className="w-10 h-10 rounded-2xl border-2 border-white shadow-md" alt="Avatar" />
            </div>
          </div>
        </header>
        
        <div className="p-4 md:p-10 max-w-7xl mx-auto w-full flex-1 overflow-y-auto overflow-x-hidden scroll-smooth">
          {children}
        </div>

        {/* Persistent Bottom Nav Mobile */}
        <nav className="md:hidden fixed bottom-6 left-6 right-6 bg-slate-900/95 backdrop-blur-xl border border-slate-800 flex justify-around p-3 z-[100] shadow-2xl rounded-[2rem]">
          <MobileNavItem active={currentView === 'home'} onClick={() => setView('home')} icon={<Icons.Home />} />
          {isAdmin ? (
            <>
              <MobileNavItem active={currentView === 'status'} onClick={() => setView('status')} icon={<Icons.Clipboard />} />
              <MobileNavItem active={currentView === 'slots'} onClick={() => setView('slots')} icon={<Icons.Settings />} />
            </>
          ) : (
            <>
              <MobileNavItem active={currentView === 'book'} onClick={() => setView('book')} icon={<Icons.Calendar />} />
              <MobileNavItem active={currentView === 'status'} onClick={() => setView('status')} icon={<Icons.Clipboard />} />
            </>
          )}
          <MobileNavItem active={currentView === 'assistant'} onClick={() => setView('assistant')} icon={<Icons.Chat />} />
        </nav>
      </main>
    </div>
  );
};

const NavItem = ({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) => (
  <button 
    type="button"
    onClick={onClick}
    className={`w-full group flex items-center space-x-3 px-5 py-3.5 rounded-2xl transition-all duration-300 cursor-pointer relative overflow-hidden ${active ? 'bg-amber-500 text-slate-900 font-black shadow-lg shadow-amber-500/20 active:scale-95' : 'text-slate-400 hover:bg-slate-800 hover:text-white hover:pl-6'}`}
  >
    {active && <div className="absolute left-0 top-0 bottom-0 w-1 bg-slate-900 rounded-r-full"></div>}
    <span className={`${active ? 'scale-110' : 'opacity-70 group-hover:opacity-100 group-hover:scale-110'} transition-all duration-300`}>
      {React.cloneElement(icon as React.ReactElement, { className: "w-5 h-5" })}
    </span>
    <span className="text-[11px] uppercase tracking-wider font-bold">{label}</span>
  </button>
);

const MobileNavItem = ({ active, onClick, icon }: { active: boolean; onClick: () => void; icon: React.ReactNode }) => (
  <button 
    type="button" 
    onClick={onClick} 
    className={`p-4 rounded-2xl transition-all duration-300 cursor-pointer active:scale-75 ${active ? 'bg-amber-500 text-slate-900 scale-110 shadow-lg shadow-amber-500/20' : 'text-slate-500 hover:text-white'}`}
  >
    {React.cloneElement(icon as React.ReactElement, { className: "w-6 h-6" })}
  </button>
);

export default Layout;
