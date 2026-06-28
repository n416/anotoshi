import React from 'react';
import { Sparkles, Star, Moon } from 'lucide-react';
import type { Rokusei, UnkiPhase } from '../utils/rokuseiEngine';

// 星人ごとのテーマカラー
const SEIJIN_THEME: Record<string, { from: string; to: string; text: string; ring: string; emoji: string }> = {
  土星人: { from: 'from-amber-500/20', to: 'to-yellow-600/20', text: 'text-amber-300', ring: 'border-amber-500/40', emoji: '🪐' },
  金星人: { from: 'from-yellow-200/20', to: 'to-amber-300/20', text: 'text-yellow-200', ring: 'border-yellow-300/40', emoji: '✨' },
  火星人: { from: 'from-red-500/20', to: 'to-orange-600/20', text: 'text-red-300', ring: 'border-red-500/40', emoji: '🔥' },
  天王星人: { from: 'from-cyan-500/20', to: 'to-blue-600/20', text: 'text-cyan-300', ring: 'border-cyan-500/40', emoji: '🌌' },
  木星人: { from: 'from-emerald-500/20', to: 'to-green-600/20', text: 'text-emerald-300', ring: 'border-emerald-500/40', emoji: '🌳' },
  水星人: { from: 'from-blue-500/20', to: 'to-indigo-600/20', text: 'text-blue-300', ring: 'border-blue-500/40', emoji: '💧' },
};

type Props = {
  profile: Rokusei;
  currentUnki: UnkiPhase;
};

export const SeijinCard: React.FC<Props> = ({ profile, currentUnki }) => {
  const theme = SEIJIN_THEME[profile.seijin] ?? SEIJIN_THEME.土星人;

  return (
    <div className={`relative overflow-hidden rounded-2xl border ${theme.ring} bg-gradient-to-br ${theme.from} ${theme.to} p-4 md:p-6 shadow-2xl`}>
      <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 blur-[60px] rounded-full pointer-events-none" />

      {/* 星人名 */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="text-4xl md:text-5xl leading-none select-none">{theme.emoji}</div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className={`text-2xl md:text-3xl font-black ${theme.text} tracking-tight`}>
              {profile.seijin}
              <span className="ml-1">{profile.signLabel}</span>
            </h2>
            {profile.isReigou && (
              <span className="inline-flex items-center gap-1 text-[10px] md:text-xs font-bold text-fuchsia-200 bg-fuchsia-500/20 border border-fuchsia-400/40 rounded-full px-2 py-0.5">
                <Moon size={11} /> 霊合星人（{profile.seijin}＋{profile.reigouPartner}）
              </span>
            )}
          </div>
          <div className="text-[11px] md:text-xs text-slate-300/80 mt-0.5">
            {profile.month}月{profile.day}日生まれ
          </div>
        </div>
      </div>

      {/* パラメータ群 */}
      <div className="relative z-10 grid grid-cols-3 gap-2 mt-4">
        <Stat label="星数（運命数）" value={`${profile.seishu}`} icon={<Star size={12} />} />
        <Stat label="空亡（天中殺）" value={`${profile.kubou[0]}${profile.kubou[1]}`} />
        <Stat label="日柱 / 年柱" value={`${profile.dayGanZhi} / ${profile.yearGanZhi}`} small />
      </div>

      {/* 今年の運気バッジ */}
      <div className="relative z-10 mt-4 flex items-center justify-between gap-2 rounded-xl bg-slate-950/40 border border-white/10 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className={theme.text} />
          <span className="text-[11px] md:text-xs text-slate-300 font-bold">今年の運気</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-lg md:text-xl font-black ${rankColor(currentUnki)}`}>
            {currentUnki.name}
          </span>
          <span className="text-[10px] text-slate-400">（{currentUnki.kana}）</span>
          {currentUnki.isDaisatsukai && (
            <span className="text-[10px] font-black text-red-300 bg-red-500/20 border border-red-500/40 rounded-full px-2 py-0.5">
              大殺界
            </span>
          )}
          {currentUnki.isChusatsukai && (
            <span className="text-[10px] font-black text-orange-300 bg-orange-500/20 border border-orange-500/40 rounded-full px-2 py-0.5">
              中殺界
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

const rankColor = (u: UnkiPhase) =>
  u.isDaisatsukai ? 'text-red-300'
    : u.isChusatsukai ? 'text-orange-300'
    : u.rank === 'good' ? 'text-emerald-300'
    : u.rank === 'caution' ? 'text-amber-300'
    : 'text-slate-200';

const Stat: React.FC<{ label: string; value: string; icon?: React.ReactNode; small?: boolean }> = ({ label, value, icon, small }) => (
  <div className="rounded-xl bg-slate-950/40 border border-white/10 px-2.5 py-2 text-center">
    <div className="text-[9px] md:text-[10px] text-slate-400 font-bold mb-1 flex items-center justify-center gap-1">
      {icon}{label}
    </div>
    <div className={`font-black text-white ${small ? 'text-xs md:text-sm' : 'text-lg md:text-xl'}`}>{value}</div>
  </div>
);
