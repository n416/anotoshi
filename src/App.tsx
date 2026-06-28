import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles, ChevronDown, ChevronUp, Settings, AlertTriangle, ShieldCheck, Calendar } from 'lucide-react';
import { calculateRokusei, getUnkiForYear, getReigouSubProfile } from './utils/rokuseiEngine';
import type { ChartSeries } from './components/UnkiChart';
import { Users } from 'lucide-react';
import { SeijinCard } from './components/SeijinCard';
import { UnkiChart } from './components/UnkiChart';
import { BirthDateModal } from './components/BirthDateModal';
import { PersonalitySection } from './components/PersonalitySection';
import { AishoModal } from './components/AishoModal';
import { type Person, loadPeople, savePeople, personColor, SELF_COLOR } from './utils/people';

// localStorage（旧 anotoshi_* からも生年月日を引き継ぐ）
const loadNum = (key: string, legacy: string, fallback: number) =>
  Number(localStorage.getItem(key) ?? localStorage.getItem(legacy)) || fallback;

export default function App() {
  const [year, setYear] = useState(() => loadNum('rokusei_year', 'anotoshi_year', 1990));
  const [month, setMonth] = useState(() => loadNum('rokusei_month', 'anotoshi_month', 1));
  const [day, setDay] = useState(() => loadNum('rokusei_day', 'anotoshi_day', 1));
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  // 初回（生年月日未保存）はオンボーディングとしてチャットを開く
  const [isOnboarding, setIsOnboarding] = useState(
    () => !(localStorage.getItem('rokusei_year') ?? localStorage.getItem('anotoshi_year'))
  );
  const [isChatOpen, setIsChatOpen] = useState(isOnboarding);
  const [isAishoOpen, setIsAishoOpen] = useState(false);
  const [people, setPeople] = useState<Person[]>(() => loadPeople());

  useEffect(() => { savePeople(people); }, [people]);

  const thisYear = new Date().getFullYear();

  useEffect(() => {
    if (isOnboarding) return; // オンボーディング完了前は既定値を保存しない
    localStorage.setItem('rokusei_year', String(year));
    localStorage.setItem('rokusei_month', String(month));
    localStorage.setItem('rokusei_day', String(day));
  }, [year, month, day, isOnboarding]);

  const safeYear = Math.max(1900, Math.min(2100, year || 1990));
  const safeMonth = Math.max(1, Math.min(12, month || 1));
  const daysInMonth = new Date(safeYear, safeMonth, 0).getDate();
  const safeDay = Math.max(1, Math.min(daysInMonth, day || 1));

  const profile = useMemo(
    () => calculateRokusei(safeYear, safeMonth, safeDay),
    [safeYear, safeMonth, safeDay]
  );

  const subProfile = useMemo(() => getReigouSubProfile(profile), [profile]);
  const currentUnki = useMemo(() => getUnkiForYear(profile, thisYear), [profile, thisYear]);
  const currentSubUnki = useMemo(() => subProfile ? getUnkiForYear(subProfile, thisYear) : null, [subProfile, thisYear]);

  // グラフ用シリーズ。霊合星人は「サブ運命星」を点線で追加する（自分・お相手とも）。
  const otherSeries = useMemo(() => {
    const arr: ChartSeries[] = [];
    // 自分が霊合なら、自分の裏（サブ）運命星を点線で
    if (subProfile) arr.push({ name: `あなた(裏:${subProfile.seijin})`, profile: subProfile, color: SELF_COLOR, dashed: true });
    // お相手（霊合ならその裏も）
    people.forEach((p, i) => {
      const pr = calculateRokusei(p.year, p.month, p.day);
      const color = personColor(i);
      arr.push({ name: p.name, profile: pr, color });
      const sub = getReigouSubProfile(pr);
      if (sub) arr.push({ name: `${p.name}(裏:${sub.seijin})`, profile: sub, color, dashed: true });
    });
    return arr;
  }, [profile, people]);

  // 次に来る大殺界（今年含む向こう12年）を探す
  const nextDaisatsukai = useMemo(() => {
    for (let y = thisYear; y <= thisYear + 12; y++) {
      const u = getUnkiForYear(profile, y);
      if (u.isDaisatsukai) {
        // 連続する大殺界の始点・終点を確定
        let start = y;
        while (getUnkiForYear(profile, start - 1).isDaisatsukai) start--;
        let end = y;
        while (getUnkiForYear(profile, end + 1).isDaisatsukai) end++;
        return { start, end, isNow: u.index >= 9 && y === thisYear };
      }
    }
    return null;
  }, [profile, thisYear]);

  const handleUpdateProfile = (y: number, m: number, d: number) => {
    setYear(y); setMonth(m); setDay(d);
  };

  const handleClearData = () => {
    ['rokusei_year', 'rokusei_month', 'rokusei_day', 'rokusei_people',
      'anotoshi_year', 'anotoshi_month', 'anotoshi_day'].forEach(k => localStorage.removeItem(k));
    window.location.reload();
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-950 text-slate-300 font-sans selection:bg-indigo-500/30">

      {/* ヘッダー */}
      <header className="flex-none bg-slate-900 border-b border-slate-700/50 px-3 md:px-5 py-2.5 flex items-center justify-between gap-3 z-40">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-amber-400" />
          <h1 className="text-sm md:text-base font-black text-slate-100 tracking-tight whitespace-nowrap">六星占術</h1>
        </div>
        {!isOnboarding && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setIsChatOpen(true)}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg transition-colors text-[11px] md:text-xs font-bold border border-slate-700/50 shadow-sm"
            >
              <Calendar size={13} className="text-indigo-400" /> {safeMonth}月{safeDay}日
            </button>
            <button
              onClick={() => setIsAishoOpen(true)}
              className="flex items-center gap-1 bg-violet-600/80 hover:bg-violet-500 text-white px-2.5 py-1.5 rounded-lg transition-colors text-[11px] md:text-xs font-bold border border-violet-500/50 shadow-sm"
            >
              <Users size={13} /> 相性
            </button>
          </div>
        )}
      </header>

      {/* 2ペイン */}
      {!isOnboarding && (
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">

          {/* 左：星人カード + 大殺界情報 */}
          <div className="w-full lg:w-5/12 p-3 md:p-5 space-y-4 lg:overflow-y-auto custom-scrollbar">
            <SeijinCard profile={profile} currentUnki={currentUnki} />

            {/* 大殺界アラート */}
            {nextDaisatsukai && (
              <div className={`rounded-2xl border p-4 ${currentUnki.isDaisatsukai
                ? 'bg-red-500/10 border-red-500/40'
                : 'bg-slate-900/50 border-slate-700/50'}`}>
                <div className="flex items-center gap-2 mb-2">
                  {currentUnki.isDaisatsukai
                    ? <AlertTriangle size={16} className="text-red-400" />
                    : <ShieldCheck size={16} className="text-emerald-400" />}
                  <span className="text-xs md:text-sm font-bold text-slate-200">
                    {currentUnki.isDaisatsukai ? '現在、大殺界の中にいます' : '次の大殺界'}
                  </span>
                </div>
                <p className="text-[11px] md:text-xs text-slate-300 leading-relaxed">
                  {currentUnki.isDaisatsukai ? (
                    <>今年（{thisYear}年）は<b className="text-red-300">「{currentUnki.name}」</b>。
                      大殺界は <b>{nextDaisatsukai.start}年〜{nextDaisatsukai.end}年</b> の3年間です。
                      新しい挑戦・大きな決断・転居や転職は控え、現状維持と守りに徹しましょう。</>
                  ) : (
                    <>次の大殺界は <b className="text-amber-300">{nextDaisatsukai.start}年〜{nextDaisatsukai.end}年</b>。
                      あと <b>{nextDaisatsukai.start - thisYear}年</b> です。それまでに勝負どころを済ませておくのが吉。</>
                  )}
                  {subProfile && currentSubUnki && (
                    <span className="block mt-2 p-2 bg-slate-950/50 rounded-lg border border-slate-700/50 text-[10px] md:text-[11px] text-slate-300">
                      ※あなたは霊合星人です。大殺界の時期でも、裏の運命星（今年の運気は<b>「{currentSubUnki.name}」</b>）の影響が同時に現れるため、複雑な運勢となります。
                    </span>
                  )}
                </p>
              </div>
            )}

            {/* 専門データ */}
            <div className="bg-slate-900/50 border border-slate-700/50 rounded-2xl overflow-hidden">
              <button
                onClick={() => setIsDetailsOpen(v => !v)}
                className="w-full flex items-center justify-between p-3.5 bg-slate-800/30 hover:bg-slate-800/50 transition-colors"
              >
                <span className="font-bold text-slate-300 text-xs md:text-sm flex items-center gap-2">
                  <Settings size={15} /> 専門データ（算出ログ）
                </span>
                {isDetailsOpen ? <ChevronUp size={18} className="text-slate-500" /> : <ChevronDown size={18} className="text-slate-500" />}
              </button>
              {isDetailsOpen && (
                <div className="p-4 border-t border-slate-700/50">
                  <div className="bg-black/40 rounded-xl p-3 font-mono text-[10px] md:text-xs text-slate-400 space-y-1.5 border border-slate-800">
                    {profile.logs.map((log, i) => (
                      <div key={i} className="flex gap-2"><span className="text-indigo-500">{'>'}</span> {log}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 右：運気グラフ + 今年の運気詳細 */}
          <div className="w-full lg:w-7/12 p-3 md:p-5 space-y-4 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-700 lg:overflow-y-auto custom-scrollbar">
            <UnkiChart
              primary={{ name: 'あなた', profile, color: SELF_COLOR }}
              others={otherSeries}
              centerYear={thisYear}
            />

            {/* 今年の運気の詳細 */}
            <div className="bg-slate-950/60 border border-slate-700/50 rounded-2xl p-4 md:p-5">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs md:text-sm font-bold text-slate-300">{thisYear}年の運勢</h3>
                <div className="flex flex-col gap-1 items-end">
                  <span className={`text-xs font-black px-2.5 py-1 rounded-full border ${currentUnki.isDaisatsukai
                    ? 'text-red-300 bg-red-500/20 border-red-500/40'
                    : currentUnki.isChusatsukai
                      ? 'text-orange-300 bg-orange-500/20 border-orange-500/40'
                      : 'text-indigo-300 bg-indigo-500/20 border-indigo-500/40'}`}>
                    {currentUnki.name}（{currentUnki.kana}）
                  </span>
                  {currentSubUnki && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded border text-slate-300 bg-slate-800/80 border-slate-600/50">
                      裏: {currentSubUnki.name}（{currentSubUnki.kana}）
                    </span>
                  )}
                </div>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{currentUnki.description}</p>
            </div>

            {/* 性格診断 */}
            <PersonalitySection profile={profile} />

            {/* 12周期の早見表 */}
            <div className="bg-slate-950/60 border border-slate-700/50 rounded-2xl p-4 md:p-5">
              <h3 className="text-xs md:text-sm font-bold text-slate-400 mb-3">運命周期（12年サイクル）</h3>
              <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                {Array.from({ length: 12 }, (_, idx) => (
                  <PhaseChip key={idx} idx={idx} active={currentUnki.index} profile={profile} subProfile={subProfile} thisYear={thisYear} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {isAishoOpen && (
        <AishoModal
          self={profile}
          people={people}
          onChange={setPeople}
          onClose={() => setIsAishoOpen(false)}
        />
      )}

      {isChatOpen && (
        <BirthDateModal
          currentYear={safeYear}
          currentMonth={safeMonth}
          currentDay={safeDay}
          isOnboarding={isOnboarding}
          onUpdateProfile={handleUpdateProfile}
          onClearData={handleClearData}
          onClose={() => {
            setIsChatOpen(false);
            setIsOnboarding(false);
          }}
        />
      )}
    </div>
  );
}

// 12周期の各チップ（その周期がいつ来るかも表示）
const PhaseChip: React.FC<{ idx: number; active: number; profile: ReturnType<typeof calculateRokusei>; subProfile: ReturnType<typeof getReigouSubProfile>; thisYear: number }> = ({ idx, active, profile, subProfile, thisYear }) => {
  // この周期に該当する直近の年を探す
  let yearForPhase = thisYear;
  for (let y = thisYear; y <= thisYear + 12; y++) {
    if (getUnkiForYear(profile, y).index === idx) { yearForPhase = y; break; }
  }
  const u = getUnkiForYear(profile, yearForPhase);
  const subU = subProfile ? getUnkiForYear(subProfile, yearForPhase) : null;
  const isActive = idx === active;
  const mainColor = u.isDaisatsukai ? 'text-red-300 border-red-500/40'
    : u.isChusatsukai ? 'text-orange-300 border-orange-500/40'
      : u.rank === 'good' ? 'text-emerald-300 border-emerald-500/30'
        : 'text-slate-300 border-slate-700';

  const subColor = subU ? (
    subU.isDaisatsukai ? 'text-red-300/80'
      : subU.isChusatsukai ? 'text-orange-300/80'
        : subU.rank === 'good' ? 'text-emerald-300/80'
          : 'text-slate-400'
  ) : '';

  return (
    <div className={`rounded-lg border px-1.5 py-1.5 flex flex-col items-center justify-center text-center ${mainColor} ${isActive ? 'ring-2 ring-amber-400 bg-amber-400/10' : 'bg-slate-900/40'}`}>
      <div className="text-[11px] md:text-xs font-bold leading-tight flex flex-col items-center">
        <span>{u.name}</span>
        {subU && <span className={`text-[9px] font-normal mt-0.5 ${subColor}`}>({subU.name})</span>}
      </div>
      <div className="text-[8px] md:text-[9px] text-slate-500 mt-1">{yearForPhase}年</div>
    </div>
  );
};


