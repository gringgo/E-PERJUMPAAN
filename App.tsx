
import React, { useState, useEffect, useMemo, useRef } from 'react';
import Layout from './components/Layout';
import Login from './components/Login';
import { AppView, Booking, Message, User, SlotConfig, DayOfWeek } from './types';
import { DEFAULT_SLOT_CONFIG, RELATIONSHIPS, Icons } from './constants';
import { getGeminiResponse } from './services/gemini';

const MAX_CAPACITY = 10;

const PRESET_TIMES = [
  { label: 'Pagi 1', value: '08:30 AM - 09:30 AM' },
  { label: 'Pagi 2', value: '09:45 AM - 10:45 AM' },
  { label: 'Pagi 3', value: '11:00 AM - 12:00 PM' },
  { label: 'Tgh Hari', value: '12:15 PM - 01:15 PM' },
  { label: 'Petang 1', value: '02:15 PM - 03:15 PM' },
  { label: 'Petang 2', value: '03:30 PM - 04:30 PM' },
];

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<AppView>('home');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchIc, setSearchIc] = useState('');
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [lastUpdatedId, setLastUpdatedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Custom Slots State
  const [slotConfig, setSlotConfig] = useState<SlotConfig>(DEFAULT_SLOT_CONFIG);
  const [mgmtDate, setMgmtDate] = useState<string>(new Date().toISOString().split('T')[0]);
  
  // State for Custom Time Picker
  const [startH, setStartH] = useState('08');
  const [startM, setStartM] = useState('00');
  const [startP, setStartP] = useState('AM');
  const [endH, setEndH] = useState('09');
  const [endM, setEndM] = useState('00');
  const [endP, setEndP] = useState('AM');

  const [formData, setFormData] = useState({
    visitorName: '',
    visitorIc: '',
    prisonerName: '',
    prisonerId: '',
    relationship: RELATIONSHIPS[1],
    date: '',
    timeSlot: ''
  });

  // Assistant State
  const [chatMessages, setChatMessages] = useState<Message[]>([
    { role: 'model', text: 'Selamat datang ke PENJARA PULAU PINANG. Saya pembantu maya E-PERJUMPAAN anda. Ada apa yang boleh saya bantu mengenai urusan lawatan? Anda juga boleh hubungi kami di talian 04-2289899.' }
  ]);
  const [userInput, setUserInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const savedBookings = localStorage.getItem('stppp_bookings');
    if (savedBookings) {
      try {
        setBookings(JSON.parse(savedBookings));
      } catch (e) {
        localStorage.removeItem('stppp_bookings');
      }
    }
    
    const savedUser = localStorage.getItem('stppp_user');
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {}
    }

    const savedSlots = localStorage.getItem('stppp_slots');
    if (savedSlots) {
      try {
        setSlotConfig(JSON.parse(savedSlots));
      } catch (e) {
        setSlotConfig(DEFAULT_SLOT_CONFIG);
      }
    }
  }, []);

  const handleLogin = (newUser: User) => {
    setUser(newUser);
    localStorage.setItem('stppp_user', JSON.stringify(newUser));
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('stppp_user');
      setUser(null);
      setView('home');
    } catch (err) {
      setUser(null);
    }
  };

  // --- MAINTENANCE FUNCTIONS ---
  const handleExportSystemData = () => {
    const backupData = {
      version: '1.2',
      exportDate: new Date().toISOString(),
      bookings,
      slotConfig
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `stppp_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    alert('Data sistem telah berjaya dieksport.');
  };

  const handleImportSystemData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const importedData = JSON.parse(content);

        if (!importedData.bookings || !importedData.slotConfig) {
          throw new Error('Format fail tidak sah.');
        }

        if (window.confirm('Amaran: Memulihkan data akan memadamkan semua rekod sedia ada dalam sistem ini. Teruskan?')) {
          setBookings(importedData.bookings);
          setSlotConfig(importedData.slotConfig);
          
          localStorage.setItem('stppp_bookings', JSON.stringify(importedData.bookings));
          localStorage.setItem('stppp_slots', JSON.stringify(importedData.slotConfig));
          
          alert('Data sistem telah berjaya dipulihkan.');
          setView('home');
        }
      } catch (error) {
        alert('Ralat: Gagal memproses fail backup. Sila pastikan anda memuat naik fail JSON yang sah.');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getDayOfWeekMalay = (dateString: string): DayOfWeek => {
    const days: DayOfWeek[] = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
    const date = new Date(dateString);
    return days[date.getDay()];
  };

  const getSlotsForDate = (date: string) => {
    if (slotConfig.special[date]) {
      return slotConfig.special[date];
    }
    const day = getDayOfWeekMalay(date);
    return slotConfig.weekly[day] || [];
  };

  const availableSlotsForDate = useMemo(() => {
    if (!formData.date) return [];
    return getSlotsForDate(formData.date);
  }, [formData.date, slotConfig]);

  const stats = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const todayBookings = bookings.filter(b => b.date === todayStr);
    const monthlyBookings = bookings.filter(b => {
      const d = new Date(b.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    return {
      total: bookings.length,
      pendingTotal: bookings.filter(b => b.status === 'Menunggu').length,
      today: {
        total: todayBookings.length,
        accepted: todayBookings.filter(b => b.status === 'Diterima').length,
        pending: todayBookings.filter(b => b.status === 'Menunggu').length,
        canceled: todayBookings.filter(b => b.status === 'Dibatalkan').length,
      },
      monthly: {
        total: monthlyBookings.length,
        accepted: monthlyBookings.filter(b => b.status === 'Diterima').length,
        pending: monthlyBookings.filter(b => b.status === 'Menunggu').length,
        canceled: monthlyBookings.filter(b => b.status === 'Dibatalkan').length,
      }
    };
  }, [bookings]);

  const getSlotUsage = (date: string) => {
    const usage: Record<string, number> = {};
    bookings
      .filter(b => b.date === date && b.status !== 'Dibatalkan')
      .forEach(b => {
        usage[b.timeSlot] = (usage[b.timeSlot] || 0) + 1;
      });
    return usage;
  };

  const currentSlotUsage = useMemo(() => {
    return getSlotUsage(formData.date);
  }, [formData.date, bookings]);

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.timeSlot) return alert('Sila pilih slot masa.');
    const count = currentSlotUsage[formData.timeSlot] || 0;
    if (count >= MAX_CAPACITY) return alert('Slot penuh.');

    setIsSubmitting(true);
    setTimeout(() => {
      const status: 'Diterima' | 'Menunggu' = count === 0 ? 'Diterima' : 'Menunggu';
      const newBooking: Booking = {
        ...formData,
        id: Math.random().toString(36).substr(2, 9).toUpperCase(),
        status,
        createdAt: new Date().toISOString()
      };
      const updated = [newBooking, ...bookings];
      setBookings(updated);
      localStorage.setItem('stppp_bookings', JSON.stringify(updated));
      setIsSubmitting(false);
      if (user?.role === 'admin') setView('status');
      else { setSearchIc(formData.visitorIc); setView('status'); }
      setFormData({
        visitorName: '', visitorIc: '', prisonerName: '', prisonerId: '',
        relationship: RELATIONSHIPS[1], date: '', timeSlot: ''
      });
      alert(`Berjaya! No Rujukan: ${newBooking.id}`);
    }, 1500);
  };

  const handleAcceptBooking = (id: string) => {
    const updated = bookings.map(item => item.id === id ? {...item, status: 'Diterima' as const} : item);
    setBookings(updated);
    localStorage.setItem('stppp_bookings', JSON.stringify(updated));
    setLastUpdatedId(id);
    setTimeout(() => setLastUpdatedId(null), 2000);
  };

  const handleCancelBooking = (id: string) => {
    if (window.confirm('Batal tempahan ini?')) {
      const updated = bookings.map(b => b.id === id ? { ...b, status: 'Dibatalkan' as const } : b);
      setBookings(updated);
      localStorage.setItem('stppp_bookings', JSON.stringify(updated));
    }
  };

  const exportToCSV = (targetDate?: string) => {
    const dataToExport = targetDate 
      ? bookings.filter(b => b.date === targetDate && b.status !== 'Dibatalkan')
      : bookings;

    if (dataToExport.length === 0) {
      alert(targetDate ? `Tiada tempahan aktif untuk tarikh ${targetDate}.` : 'Tiada data untuk dieksport.');
      return;
    }

    const sortedData = [...dataToExport].sort((a, b) => a.timeSlot.localeCompare(b.timeSlot));
    const headers = ['ID TEMPAHAN', 'MASA SLOT', 'NAMA PELAWAT', 'IC PELAWAT', 'NAMA PROSPEK', 'NO SMPP', 'HUBUNGAN', 'TARIKH', 'STATUS'];
    const rows = sortedData.map(b => [
      b.id, b.timeSlot, b.visitorName, b.visitorIc, b.prisonerName, b.prisonerId, b.relationship, b.date, b.status
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(value => `"${value}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const fileName = targetDate 
      ? `senarai_perjumpaan_${targetDate}.csv` 
      : `semua_tempahan_${new Date().toISOString().split('T')[0]}.csv`;
      
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const addSlotToDate = (date: string, slot: string) => {
    const currentSlots = getSlotsForDate(date);
    if (currentSlots.includes(slot)) return alert('Slot sudah wujud.');
    const newSpecial = { ...slotConfig.special, [date]: [...currentSlots, slot] };
    const updated = { ...slotConfig, special: newSpecial };
    setSlotConfig(updated);
    localStorage.setItem('stppp_slots', JSON.stringify(updated));
  };

  const removeSlotFromDate = (date: string, slot: string) => {
    const currentSlots = getSlotsForDate(date);
    const newSlots = currentSlots.filter(s => s !== slot);
    const newSpecial = { ...slotConfig.special, [date]: newSlots };
    const updated = { ...slotConfig, special: newSpecial };
    setSlotConfig(updated);
    localStorage.setItem('stppp_slots', JSON.stringify(updated));
  };

  const saveAsWeeklyDefault = (date: string) => {
    const day = getDayOfWeekMalay(date);
    if (window.confirm(`Jadikan slot pada ${date} sebagai jadual tetap untuk setiap hari ${day}?`)) {
      const currentSlots = getSlotsForDate(date);
      const updated = {
        ...slotConfig,
        weekly: { ...slotConfig.weekly, [day]: [...currentSlots] }
      };
      setSlotConfig(updated);
      localStorage.setItem('stppp_slots', JSON.stringify(updated));
      alert('Jadual mingguan dikemaskini.');
    }
  };

  const resetToDefaultWeekly = (date: string) => {
    if (window.confirm(`Padam perubahan khas dan kembali ke jadual mingguan asal untuk tarikh ${date}?`)) {
      const newSpecial = { ...slotConfig.special };
      delete newSpecial[date];
      const updated = { ...slotConfig, special: newSpecial };
      setSlotConfig(updated);
      localStorage.setItem('stppp_slots', JSON.stringify(updated));
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim()) return;
    setChatMessages(prev => [...prev, { role: 'user', text: userInput }]);
    setUserInput('');
    setIsTyping(true);
    const response = await getGeminiResponse(userInput);
    setChatMessages(prev => [...prev, { role: 'model', text: response || '' }]);
    setIsTyping(false);
  };

  if (!user) return <Login onLogin={handleLogin} />;

  const renderContent = () => {
    const isAdmin = user.role === 'admin';
    switch (view) {
      case 'home':
        return (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="relative overflow-hidden rounded-3xl bg-slate-900 text-white p-8 md:p-12 shadow-2xl">
              <div className="relative z-10 max-w-2xl">
                <div className="mb-4 inline-flex items-center px-3 py-1 bg-amber-500/20 text-amber-500 rounded-full text-xs font-bold uppercase tracking-wider">
                  Selamat Kembali, {user.name}
                </div>
                <h1 className="text-4xl md:text-5xl font-black mb-4 uppercase leading-tight tracking-tight text-white">Portal rasmi tempahan lawatan prospek</h1>
                <p className="text-slate-300 text-lg mb-8 font-medium">Uruskan perjumpaan keluarga dengan selamat dan efisien di Penjara Pulau Pinang.</p>
                <div className="flex flex-wrap gap-4">
                  {isAdmin ? (
                    <button onClick={() => setView('status')} className="px-8 py-3.5 bg-slate-700 text-white rounded-xl font-black uppercase text-xs tracking-widest hover:bg-slate-600 transition-all shadow-lg active:scale-95">Urus Semua Tempahan</button>
                  ) : (
                    <>
                      <button onClick={() => setView('book')} className="px-8 py-3.5 bg-amber-500 text-slate-900 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-amber-400 transition-all shadow-lg shadow-amber-500/20 active:scale-95">Buat Tempahan Lawatan</button>
                      <button onClick={() => setView('status')} className="px-8 py-3.5 bg-white/10 backdrop-blur text-white border border-white/20 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-white/20 transition-all active:scale-95">Semak Status Saya</button>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md hover:-translate-y-1">
                <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mb-4"><Icons.Home /></div>
                <h3 className="font-black text-xs uppercase tracking-widest text-slate-900 mb-2">Penerimaan Automatik</h3>
                <p className="text-slate-500 text-sm font-medium">Permohonan pertama bagi setiap sesi akan diterima secara automatik jika slot masih kosong.</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md hover:-translate-y-1">
                <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center mb-4"><Icons.Calendar /></div>
                <h3 className="font-black text-xs uppercase tracking-widest text-slate-900 mb-2">Sistem Had Sesi</h3>
                <p className="text-slate-500 text-sm font-medium">Setiap sesi dihadkan kepada 10 pelawat sahaja untuk menjamin kualiti perjumpaan.</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md hover:-translate-y-1">
                <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center mb-4"><Icons.Chat /></div>
                <h3 className="font-black text-xs uppercase tracking-widest text-slate-900 mb-2">Sokongan AI</h3>
                <p className="text-slate-500 text-sm font-medium">Gunakan pembantu AI kami untuk mendapatkan maklumat pantas mengenai prosedur.</p>
              </div>
            </div>
          </div>
        );
      case 'book':
        return (
          <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-slate-900 p-6 text-white text-center">
              <h2 className="text-2xl font-black uppercase tracking-tight text-white">Borang Tempahan Lawatan</h2>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Lengkapkan butiran untuk pengesahan</p>
            </div>
            <form onSubmit={handleBookingSubmit} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Nama Pelawat</label>
                  <input required type="text" value={formData.visitorName} onChange={e => setFormData({...formData, visitorName: e.target.value})} className="w-full px-4 py-3.5 rounded-xl border border-slate-200 outline-none font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">No. IC Pelawat</label>
                  <input required type="text" value={formData.visitorIc} onChange={e => setFormData({...formData, visitorIc: e.target.value})} className="w-full px-4 py-3.5 rounded-xl border border-slate-200 outline-none font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Nama Prospek</label>
                  <input required type="text" value={formData.prisonerName} onChange={e => setFormData({...formData, prisonerName: e.target.value})} className="w-full px-4 py-3.5 rounded-xl border border-slate-200 outline-none font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">No. SMPP</label>
                  <input required type="text" value={formData.prisonerId} onChange={e => setFormData({...formData, prisonerId: e.target.value})} className="w-full px-4 py-3.5 rounded-xl border border-slate-200 outline-none font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Hubungan</label>
                  <select required value={formData.relationship} onChange={e => setFormData({...formData, relationship: e.target.value})} className="w-full px-4 py-3.5 rounded-xl border border-slate-200 outline-none bg-white font-medium">
                    {RELATIONSHIPS.map(rel => <option key={rel} value={rel}>{rel}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Tarikh Perjumpaan</label>
                  <input required type="date" value={formData.date} min={new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]} onChange={e => setFormData({...formData, date: e.target.value})} className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-amber-500 outline-none font-medium" />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Pilih Slot Masa</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {availableSlotsForDate.length > 0 ? (
                      availableSlotsForDate.map(slot => {
                        const count = currentSlotUsage[slot] || 0;
                        const isFull = count >= MAX_CAPACITY;
                        return (
                          <button key={slot} type="button" disabled={isFull} onClick={() => setFormData({...formData, timeSlot: slot})} className={`px-4 py-3 rounded-xl text-xs font-black border transition-all ${formData.timeSlot === slot ? 'bg-amber-100 border-amber-500 text-amber-700' : isFull ? 'bg-slate-100 text-slate-400' : 'bg-white hover:border-slate-300'}`}>
                            {slot} <br/>
                            <span className={isFull ? 'text-red-500' : 'text-green-600'}>{isFull ? 'PENUH' : `SISA ${MAX_CAPACITY - count}`}</span>
                          </button>
                        );
                      })
                    ) : <p className="col-span-full py-8 text-center text-slate-400 font-bold uppercase text-[10px]">Sila pilih tarikh terlebih dahulu.</p>}
                  </div>
                </div>
              </div>
              <button disabled={isSubmitting || !formData.timeSlot} className="w-full py-4 bg-amber-500 text-slate-900 rounded-xl font-black uppercase text-sm tracking-widest hover:bg-amber-400 active:scale-95 disabled:opacity-50">
                {isSubmitting ? 'Memproses...' : 'Hantar Permohonan'}
              </button>
            </form>
          </div>
        );
      case 'slots':
        const mgmtSlots = getSlotsForDate(mgmtDate);
        const mgmtUsage = getSlotUsage(mgmtDate);
        const hours = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
        const minutes = ['00', '15', '30', '45'];
        const periods = ['AM', 'PM'];
        const isSpecial = !!slotConfig.special[mgmtDate];

        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Urus Jadual & Kapasiti</h2>
                <p className="text-slate-500 text-sm font-medium">Tetapkan slot mengikut tarikh tempahan spesifik.</p>
              </div>
              <div className="flex gap-2">
                <input type="date" value={mgmtDate} onChange={e => setMgmtDate(e.target.value)} className="px-4 py-2 border rounded-xl font-black text-xs outline-none focus:ring-2 focus:ring-amber-500 shadow-sm" />
                <button 
                  onClick={() => exportToCSV(mgmtDate)}
                  className="px-4 py-2 bg-green-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-green-700 shadow-md active:scale-95 flex items-center gap-2"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-white">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                  </svg>
                  Muat Turun Senarai
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
                <div className="p-6 bg-slate-50 border-b flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center text-slate-600"><Icons.Calendar /></div>
                    <div>
                      <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">{getDayOfWeekMalay(mgmtDate)}, {mgmtDate}</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{isSpecial ? 'Jadual Khas Aktif' : 'Menggunakan Jadual Tetap'}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {isSpecial && <button onClick={() => resetToDefaultWeekly(mgmtDate)} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-[9px] font-black uppercase tracking-widest border border-red-100">Reset ke Asal</button>}
                    <button onClick={() => saveAsWeeklyDefault(mgmtDate)} className="px-3 py-1.5 bg-amber-500 text-slate-900 rounded-lg text-[9px] font-black uppercase tracking-widest shadow-sm">Jadikan Jadual Tetap</button>
                  </div>
                </div>
                
                <div className="p-6 flex-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {mgmtSlots.map(slot => {
                      const count = mgmtUsage[slot] || 0;
                      return (
                        <div key={slot} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-2xl group transition-all hover:border-amber-500">
                          <div>
                            <p className="text-xs font-black text-slate-700 uppercase tracking-tight">{slot}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                <div className={`h-full ${count >= MAX_CAPACITY ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${(count / MAX_CAPACITY) * 100}%` }}></div>
                              </div>
                              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{count} / {MAX_CAPACITY} Pelawat</span>
                            </div>
                          </div>
                          <button onClick={() => removeSlotFromDate(mgmtDate, slot)} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5"><path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" /></svg>
                          </button>
                        </div>
                      );
                    })}
                    {mgmtSlots.length === 0 && <p className="col-span-full py-12 text-center text-slate-400 font-bold uppercase text-[10px]">Tiada rekod tempahan ditemui.</p>}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                  <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Tambah Sesi Pantas</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {PRESET_TIMES.map(p => (
                      <button key={p.label} onClick={() => addSlotToDate(mgmtDate, p.value)} className="px-3 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-black text-slate-600 hover:bg-amber-500 hover:text-white transition-all uppercase">{p.label}</button>
                    ))}
                  </div>
                </div>
                <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                  <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Masa Khas</h4>
                  <div className="space-y-3 p-4 bg-slate-50 rounded-2xl">
                    <div className="flex items-center gap-2">
                      <select value={startH} onChange={e => setStartH(e.target.value)} className="flex-1 bg-white border px-1 py-1.5 rounded-lg text-xs font-black">{hours.map(h => <option key={h} value={h}>{h}</option>)}</select>
                      <span className="font-black text-slate-400">:</span>
                      <select value={startM} onChange={e => setStartM(e.target.value)} className="flex-1 bg-white border px-1 py-1.5 rounded-lg text-xs font-black">{minutes.map(m => <option key={m} value={m}>{m}</option>)}</select>
                      <select value={startP} onChange={e => setStartP(e.target.value)} className="flex-1 bg-white border px-1 py-1.5 rounded-lg text-xs font-black">{periods.map(p => <option key={p} value={p}>{p}</option>)}</select>
                    </div>
                    <div className="flex items-center gap-2">
                      <select value={endH} onChange={e => setEndH(e.target.value)} className="flex-1 bg-white border px-1 py-1.5 rounded-lg text-xs font-black">{hours.map(h => <option key={h} value={h}>{h}</option>)}</select>
                      <span className="font-black text-slate-400">:</span>
                      <select value={endM} onChange={e => setEndM(e.target.value)} className="flex-1 bg-white border px-1 py-1.5 rounded-lg text-xs font-black">{minutes.map(m => <option key={m} value={m}>{m}</option>)}</select>
                      <select value={endP} onChange={e => setEndP(e.target.value)} className="flex-1 bg-white border px-1 py-1.5 rounded-lg text-xs font-black">{periods.map(p => <option key={p} value={p}>{p}</option>)}</select>
                    </div>
                    <button onClick={() => addSlotToDate(mgmtDate, `${startH}:${startM} ${startP} - ${endH}:${endM} ${endP}`)} className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest active:scale-95 shadow-md">Tambah Sesi</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'status':
        const filteredBookings = isAdmin 
          ? bookings.filter(b => {
              const query = adminSearchQuery.toLowerCase();
              return (
                b.visitorName.toLowerCase().includes(query) ||
                b.prisonerName.toLowerCase().includes(query) ||
                b.visitorIc.includes(query) ||
                b.prisonerId.toLowerCase().includes(query) ||
                b.date.includes(query) ||
                b.id.toLowerCase().includes(query)
              );
            })
          : bookings.filter(b => b.visitorIc === searchIc && searchIc !== '');
          
        const todayDateStr = new Date().toISOString().split('T')[0];

        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            {isAdmin ? (
              <div className="space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Dashboard Pentadbir</h2>
                    <p className="text-slate-500 text-sm font-medium">Pantau statistik perjumpaan harian dan bulanan secara visual.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => exportToCSV(todayDateStr)} className="px-4 py-2 bg-amber-500 text-slate-900 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95 flex items-center gap-2">
                       <Icons.Clipboard /> Muat Turun CSV Hari Ini
                    </button>
                    <button onClick={() => exportToCSV()} className="px-4 py-2 bg-slate-800 text-white rounded-xl font-black text-[10px] uppercase tracking-widest shadow-md active:scale-95">
                       Eksport Penuh
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-500"></span> Statistik Hari Ini ({todayDateStr})
                      </h3>
                      <span className="text-[10px] font-black text-slate-400 uppercase">{stats.today.total} Tempahan</span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-4 bg-green-50 rounded-2xl border border-green-100 text-center">
                        <div className="text-lg font-black text-green-700">{stats.today.accepted}</div>
                        <div className="text-[8px] font-black text-green-600 uppercase tracking-widest">Diterima</div>
                      </div>
                      <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 text-center">
                        <div className="text-lg font-black text-amber-700">{stats.today.pending}</div>
                        <div className="text-[8px] font-black text-green-600 uppercase tracking-widest">Menunggu</div>
                      </div>
                      <div className="p-4 bg-red-50 rounded-2xl border border-red-100 text-center">
                        <div className="text-lg font-black text-red-700">{stats.today.canceled}</div>
                        <div className="text-[8px] font-black text-red-600 uppercase tracking-widest">Dibatalkan</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900 p-6 rounded-3xl text-white shadow-xl space-y-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span> Prestasi Bulanan ({new Date().toLocaleString('ms-MY', { month: 'long' })})
                      </h3>
                      <span className="text-[10px] font-black text-slate-400 uppercase">{stats.monthly.total} Permohonan</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                        <div className="text-2xl font-black text-white">{stats.monthly.accepted}</div>
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Berjaya Diluluskan</div>
                      </div>
                      <div className="bg-white/5 p-4 rounded-2xl border border-white/10">
                        <div className="text-2xl font-black text-amber-500">{stats.pendingTotal}</div>
                        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-1">Jumlah Tunggakan</div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="h-px bg-slate-200"></div>
                
                {/* Admin Search Bar */}
                <div className="bg-slate-900/5 p-6 rounded-3xl border border-slate-200 shadow-inner flex flex-col md:flex-row items-center gap-4">
                  <div className="relative flex-1 w-full">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                      </svg>
                    </div>
                    <input 
                      type="text" 
                      placeholder="Cari bila berjumpa (tarikh), siapa jumpa (pelawat/prospek), IC atau SMPP..." 
                      value={adminSearchQuery} 
                      onChange={e => setAdminSearchQuery(e.target.value)} 
                      className="w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-slate-200 outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 font-bold text-slate-800 transition-all bg-white" 
                    />
                  </div>
                  {adminSearchQuery && (
                    <button 
                      onClick={() => setAdminSearchQuery('')}
                      className="px-6 py-4 bg-slate-200 text-slate-700 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-300 transition-all active:scale-95"
                    >
                      Batal Carian
                    </button>
                  )}
                </div>
                <div className="flex justify-between items-center">
                   <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">
                     {adminSearchQuery ? `Hasil Carian: ${filteredBookings.length} rekod ditemui` : 'Log Tempahan Terbaru'}
                   </h3>
                </div>
              </div>
            ) : <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Semak Status Tempahan</h2>}
            
            {!isAdmin && (
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4">
                <input type="text" placeholder="Masukkan No. IC Pelawat..." value={searchIc} onChange={e => setSearchIc(e.target.value)} className="flex-1 px-4 py-3.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500 font-medium" />
                <button className="px-8 py-3.5 bg-slate-900 text-white rounded-xl font-black uppercase text-xs tracking-widest">Cari Status</button>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4">
              {filteredBookings.map(b => (
                <div key={b.id} className={`bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col md:flex-row ${b.status === 'Dibatalkan' ? 'opacity-75 grayscale' : ''} ${lastUpdatedId === b.id ? 'animate-success-glow z-10' : ''}`}>
                  <div className={`w-2 md:w-3 shrink-0 ${b.status === 'Diterima' ? 'bg-green-500' : b.status === 'Dibatalkan' ? 'bg-red-500' : 'bg-amber-500'}`}></div>
                  <div className="flex-1 p-6 md:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="space-y-2">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Maklumat Prospek</span>
                      <h4 className="font-black text-slate-900 text-xl uppercase tracking-tight">{b.prisonerName}</h4>
                      <p className="text-[10px] font-black text-amber-600 bg-amber-50 px-2 py-1 rounded inline-block">ID: {b.prisonerId}</p>
                    </div>
                    <div className="space-y-2">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Pelawat & Hubungan</span>
                      <h4 className="font-black text-slate-800 uppercase tracking-tight">{b.visitorName}</h4>
                      <p className="text-[10px] font-bold text-slate-500">Hubungan: {b.relationship}</p>
                      <p className="text-[9px] text-slate-400 font-bold mt-1">IC: {b.visitorIc}</p>
                    </div>
                    <div className="space-y-4">
                      <div className="bg-slate-50 p-4 rounded-2xl flex justify-between items-center">
                        <div className="text-[10px] font-black text-slate-800 uppercase leading-relaxed">📅 {b.date}<br/>⏰ {b.timeSlot}</div>
                        <span className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${b.status === 'Diterima' ? 'bg-green-100 text-green-700' : b.status === 'Dibatalkan' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{b.status}</span>
                      </div>
                      <div className="flex gap-2">
                        {isAdmin && b.status === 'Menunggu' && <button onClick={() => handleAcceptBooking(b.id)} className="flex-1 py-2 bg-green-600 text-white text-[10px] font-black uppercase tracking-widest rounded-xl shadow-lg shadow-green-600/20 active:scale-95 transition-all">Terima</button>}
                        {((isAdmin && b.status !== 'Dibatalkan') || (!isAdmin && b.status === 'Menunggu')) && <button onClick={() => handleCancelBooking(b.id)} className="flex-1 py-2 bg-white border border-red-100 text-red-500 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-red-50 active:scale-95 transition-all">Batal</button>}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {filteredBookings.length === 0 && <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-slate-400 font-bold uppercase tracking-widest">Tiada rekod tempahan ditemui.</div>}
            </div>
          </div>
        );
      case 'rules':
        return (
          <div className="max-w-5xl mx-auto space-y-10 animate-in slide-in-from-right-4 duration-500 pb-12">
            <div className="text-center space-y-4">
              <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tight text-slate-900">Peraturan Lawatan & Etika</h2>
              <p className="text-slate-500 text-lg max-w-2xl mx-auto font-medium">Sila pastikan anda mematuhi semua peraturan yang ditetapkan untuk kelancaran sesi perjumpaan.</p>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-100 text-amber-800 rounded-full text-xs font-black uppercase">
                 📞 Talian Rasmi: 04-2289899
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Etika Berpakaian</h3>
                <ul className="space-y-3 text-sm text-slate-600 font-medium">
                  <li className="flex items-start gap-3"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0"></span>Wajib sopan & menutup aurat.</li>
                  <li className="flex items-start gap-3 text-red-500 font-bold"><span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"></span>DILARANG: Seluar pendek, jeans koyak, T-shirt tanpa kolar.</li>
                </ul>
              </div>
              <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Dokumen Identiti</h3>
                <ul className="space-y-3 text-sm text-slate-600 font-medium">
                  <li className="flex items-start gap-3"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>Wajib MyKad ASAL atau Pasport ASAL.</li>
                  <li className="flex items-start gap-3 text-red-500 font-bold"><span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"></span>Salinan fotostat TIDAK DITERIMA.</li>
                </ul>
              </div>
              <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Waktu Hadir</h3>
                <ul className="space-y-3 text-sm text-slate-600 font-medium">
                  <li className="flex items-start gap-3 font-bold text-slate-900"><span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0"></span>Tiba 30 minit awal sebelum slot.</li>
                  <li className="flex items-start gap-3 text-red-500 font-bold"><span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0"></span>JUMAAT: TUTUP sepenuhnya.</li>
                </ul>
              </div>
            </div>
          </div>
        );
      case 'maintenance':
        return (
          <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500">
            <div>
              <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Pusat Kawalan Data & Senggaraan</h2>
              <p className="text-slate-500 text-sm font-medium">Uruskan pangkalan data aplikasi untuk tujuan backup dan pemulihan.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 space-y-6">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Simpan Data (Backup)</h3>
                <button onClick={handleExportSystemData} className="w-full py-4 bg-blue-600 text-white rounded-xl font-black uppercase text-xs tracking-widest hover:bg-blue-700 active:scale-95 transition-all">Eksport Sekarang</button>
              </div>
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 space-y-6">
                <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Pulihkan Data (Restore)</h3>
                <input type="file" ref={fileInputRef} accept=".json" onChange={handleImportSystemData} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} className="w-full py-4 bg-amber-500 text-slate-900 rounded-xl font-black uppercase text-xs tracking-widest hover:bg-amber-400 active:scale-95 transition-all">Muat Naik Fail Backup</button>
              </div>
            </div>
          </div>
        );
      case 'assistant':
        return (
          <div className="max-w-4xl mx-auto h-[calc(100vh-250px)] flex flex-col bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="bg-slate-900 p-5 text-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-slate-900 shadow-lg shadow-amber-500/20"><Icons.Chat /></div>
                <div><h2 className="font-black uppercase tracking-tight text-lg leading-none text-white">Pembantu AI E-PERJUMPAAN</h2><p className="text-[9px] text-slate-400 uppercase tracking-widest font-black mt-1">Sokongan Maya Penjara Pulau Pinang</p></div>
              </div>
              <div className="text-right hidden sm:block">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Talian Hubungan</p>
                <p className="text-xs font-black text-amber-500">04-2289899</p>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
              {chatMessages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] px-5 py-3.5 rounded-2xl text-sm font-medium shadow-sm ${m.role === 'user' ? 'bg-amber-500 text-slate-900 rounded-br-none' : 'bg-white text-slate-700 rounded-bl-none border border-slate-100'}`}>{m.text}</div>
                </div>
              ))}
              {isTyping && <div className="text-[10px] text-slate-400 animate-pulse font-black uppercase tracking-widest flex items-center gap-2">AI sedang menaip...</div>}
            </div>
            <div className="p-4 bg-white border-t flex gap-2">
              <input type="text" value={userInput} onChange={e => setUserInput(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleSendMessage()} className="flex-1 px-5 py-3.5 rounded-2xl border border-slate-200 outline-none focus:ring-2 focus:ring-amber-500 font-medium text-slate-900" placeholder="Tanya tentang pakaian, waktu melawat, dll..." />
              <button onClick={handleSendMessage} className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center hover:bg-slate-800 transition-all shadow-lg active:scale-95"><Icons.Chat /></button>
            </div>
          </div>
        );
      default: return null;
    }
  };

  return <Layout currentView={view} setView={setView} user={user} onLogout={handleLogout}>{renderContent()}</Layout>;
};

export default App;
