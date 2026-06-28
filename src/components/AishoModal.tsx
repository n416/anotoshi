import React, { useState } from 'react';
import { X, Users, ChevronDown, Plus, Trash2 } from 'lucide-react';
import type { Rokusei, AishoRank } from '../utils/rokuseiEngine';
import { calculateRokusei, getAisho } from '../utils/rokuseiEngine';
import { type Person, personColor, nextPersonName } from '../utils/people';

const RANK_STYLE: Record<AishoRank, { text: string; bg: string; border: string }> = {
  best: { text: 'text-violet-300', bg: 'bg-violet-500/10', border: 'border-violet-500/40' },
  good: { text: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/40' },
  caution: { text: 'text-amber-300', bg: 'bg-amber-500/10', border: 'border-amber-500/40' },
};

type Props = {
  self: Rokusei;
  people: Person[];
  onChange: (people: Person[]) => void;
  onClose: () => void;
};

export const AishoModal: React.FC<Props> = ({ self, people, onChange, onClose }) => {
  const [year, setYear] = useState(1990);
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);

  const daysInMonth = new Date(year, month, 0).getDate();
  const safeDay = Math.min(day, daysInMonth);

  const addPerson = () => {
    const newPerson: Person = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: nextPersonName(people),
      year, month, day: safeDay,
    };
    onChange([...people, newPerson]);
  };

  const removePerson = (id: string) => onChange(people.filter(p => p.id !== id));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[90vh] ring-1 ring-violet-500/20 animate-in zoom-in-95 duration-300">

        {/* ヘッダー */}
        <div className="bg-slate-800/80 p-4 border-b border-slate-700 flex justify-between items-center">
          <div className="flex items-center gap-2 text-violet-400">
            <Users size={18} />
            <h3 className="font-bold text-sm md:text-base">相性・人物管理</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors p-2 rounded-full hover:bg-slate-700">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-y-auto p-4 md:p-6 space-y-5 custom-scrollbar">
          {/* 追加フォーム */}
          <div className="rounded-2xl bg-slate-950/50 border border-slate-700/50 p-3">
            <p className="text-xs font-bold text-slate-400 mb-2">お相手を追加（次の名前：{nextPersonName(people)}）</p>
            <div className="flex items-center gap-2">
              <Sel value={year} onChange={setYear} options={Array.from({ length: 131 }, (_, i) => 1900 + i)} suffix="年" />
              <Sel value={month} onChange={setMonth} options={Array.from({ length: 12 }, (_, i) => i + 1)} suffix="月" />
              <Sel value={safeDay} onChange={setDay} options={Array.from({ length: daysInMonth }, (_, i) => i + 1)} suffix="日" />
              <button
                onClick={addPerson}
                className="shrink-0 flex items-center gap-1 bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs rounded-lg px-3 py-2 transition-colors"
              >
                <Plus size={14} /> 追加
              </button>
            </div>
          </div>

          {/* 登録済み一覧 */}
          {people.length === 0 ? (
            <p className="text-center text-slate-500 text-xs py-6">まだ誰も登録されていません。<br />お相手を追加すると、相性とグラフが表示されます。</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-400">登録済み（{people.length}人）</p>
              {people.map((person, i) => {
                const profile = calculateRokusei(person.year, person.month, person.day);
                const aisho = getAisho(self, profile);
                const style = RANK_STYLE[aisho.rank];
                const color = personColor(i);
                return (
                  <div key={person.id} className={`rounded-xl border ${style.border} ${style.bg} p-3`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center font-black text-slate-900 text-xs" style={{ backgroundColor: color }}>
                          {person.name}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {profile.seijin}{profile.signLabel}{profile.isReigou && <span className="text-fuchsia-300 text-[10px] ml-1">霊合</span>}
                          </div>
                          <div className="text-[10px] text-slate-400">{person.month}月{person.day}日生まれ</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right">
                          <div className={`text-lg font-black leading-none ${style.text}`}>{aisho.stars}</div>
                          <div className={`text-[9px] ${style.text}`}>{aisho.label}</div>
                        </div>
                        <button
                          onClick={() => removePerson(person.id)}
                          className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors"
                          aria-label={`${person.name}を削除`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300/90 leading-relaxed mt-2">{aisho.description}</p>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-[10px] text-slate-500 text-center">
            ※ 相性は六星占術の「グループ相性」（土金天グループ／火木水グループ）に基づきます。登録した人は運気グラフにも重ねて表示されます。
          </p>
        </div>
      </div>
    </div>
  );
};

const Sel: React.FC<{ value: number; onChange: (v: number) => void; options: number[]; suffix: string }> = ({ value, onChange, options, suffix }) => (
  <div className="relative flex-1 min-w-0">
    <select
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full appearance-none bg-slate-800 border border-slate-700 text-slate-100 text-sm font-bold rounded-lg pl-2.5 pr-6 py-2 focus:outline-none focus:ring-1 focus:ring-violet-500 cursor-pointer"
    >
      {options.map(o => <option key={o} value={o}>{o}{suffix}</option>)}
    </select>
    <ChevronDown size={13} className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
  </div>
);
