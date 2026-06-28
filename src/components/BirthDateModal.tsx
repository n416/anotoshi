import { useState, useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';

interface BirthDateModalProps {
  currentYear: number;
  currentMonth: number;
  currentDay: number;
  isOnboarding: boolean;
  onUpdateProfile: (year: number, month: number, day: number) => void;
  onClose: () => void;
  onClearData?: () => void;
}

export const BirthDateModal = ({
  currentYear, currentMonth, currentDay,
  isOnboarding, onUpdateProfile, onClose, onClearData
}: BirthDateModalProps) => {
  const [y, setY] = useState(isOnboarding ? 1990 : currentYear);
  const [m, setM] = useState(isOnboarding ? 1 : currentMonth);
  const [d, setD] = useState(isOnboarding ? 1 : currentDay);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleSave = () => {
    onUpdateProfile(y, m, d);
    onClose();
  };

  const daysInMonth = new Date(y, m, 0).getDate();

  // 月が変わって日が存在しなくなる場合（例: 31日から2月に変更）への対応
  useEffect(() => {
    if (d > daysInMonth) {
      setD(daysInMonth);
    }
  }, [y, m, d, daysInMonth]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-2xl shadow-2xl flex flex-col overflow-hidden ring-1 ring-indigo-500/20 relative animate-in zoom-in-95 duration-300">
        <div className="bg-slate-800/80 p-4 border-b border-slate-700 flex justify-between items-center backdrop-blur-sm z-10">
          <div className="flex items-center gap-2 text-amber-400">
            <Sparkles size={18} />
            <h3 className="font-bold tracking-wider text-sm">生年月日の設定</h3>
          </div>
          {!isOnboarding && (
            <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-full hover:bg-slate-700">
              <X size={18} />
            </button>
          )}
        </div>
        
        <div className="p-6 md:p-8 space-y-6">
          <p className="text-slate-300 text-sm text-center">
            {isOnboarding ? 'あなたの生年月日を入力してください。' : '生年月日を変更します。'}
          </p>

          <div className="flex items-center justify-center gap-2">
            <div className="flex-1 relative">
              <label className="block text-[10px] md:text-xs font-bold text-slate-500 mb-1 ml-1">年</label>
              <select value={y} onChange={e => setY(Number(e.target.value))} className="w-full appearance-none bg-slate-950 border border-slate-700 text-slate-100 text-sm md:text-base font-bold rounded-xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer">
                {Array.from({length: 120}, (_, i) => new Date().getFullYear() - i).map(year => (
                  <option key={year} value={year}>{year}年</option>
                ))}
              </select>
            </div>
            <div className="w-24 relative">
              <label className="block text-[10px] md:text-xs font-bold text-slate-500 mb-1 ml-1">月</label>
              <select value={m} onChange={e => setM(Number(e.target.value))} className="w-full appearance-none bg-slate-950 border border-slate-700 text-slate-100 text-sm md:text-base font-bold rounded-xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer text-center">
                {Array.from({length: 12}, (_, i) => i + 1).map(month => (
                  <option key={month} value={month}>{month}月</option>
                ))}
              </select>
            </div>
            <div className="w-24 relative">
              <label className="block text-[10px] md:text-xs font-bold text-slate-500 mb-1 ml-1">日</label>
              <select value={d} onChange={e => setD(Number(e.target.value))} className="w-full appearance-none bg-slate-950 border border-slate-700 text-slate-100 text-sm md:text-base font-bold rounded-xl px-3 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer text-center">
                {Array.from({length: daysInMonth}, (_, i) => i + 1).map(day => (
                  <option key={day} value={day}>{day}日</option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={handleSave}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-xl transition-colors shadow-[0_0_15px_rgba(79,70,229,0.3)] text-sm md:text-base"
            >
              {isOnboarding ? '占う' : '保存する'}
            </button>
          </div>

          {!isOnboarding && onClearData && (
            <div className="pt-4 border-t border-slate-800 text-center">
              {showClearConfirm ? (
                <div className="flex items-center justify-center gap-2">
                  <button onClick={() => setShowClearConfirm(false)} className="text-xs text-slate-400 hover:text-white px-3 py-1.5 transition-colors">キャンセル</button>
                  <button onClick={onClearData} className="text-xs text-red-400 hover:text-red-300 font-bold px-3 py-1.5 bg-red-500/10 rounded-lg transition-colors">本当に初期化する</button>
                </div>
              ) : (
                <button onClick={() => setShowClearConfirm(true)} className="text-xs text-slate-500 hover:text-red-400 transition-colors">データを初期化（削除）</button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
