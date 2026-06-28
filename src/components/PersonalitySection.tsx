import React from 'react';
import { UserCircle, Moon } from 'lucide-react';
import type { Rokusei } from '../utils/rokuseiEngine';
import { getPersonality } from '../utils/rokuseiEngine';

export const PersonalitySection: React.FC<{ profile: Rokusei }> = ({ profile }) => {
  const p = getPersonality(profile);

  return (
    <div className="bg-slate-950/60 border border-slate-700/50 rounded-2xl p-4 md:p-5">
      <div className="flex items-center gap-2 mb-3">
        <UserCircle size={16} className="text-emerald-400" />
        <h3 className="text-xs md:text-sm font-bold text-slate-300">あなたの性格（{profile.seijin}{profile.signLabel}）</h3>
      </div>

      <p className="text-sm font-bold text-emerald-300 mb-2">「{p.catch}」</p>
      <p className="text-sm text-slate-300 leading-relaxed mb-3">{p.base}</p>

      <div className="rounded-xl bg-slate-900/50 border border-slate-700/50 p-3 mb-2">
        <div className="text-[10px] font-bold text-indigo-300 mb-1">{profile.signLabel}（{profile.sign === 'plus' ? 'プラス' : 'マイナス'}）の傾向</div>
        <p className="text-[13px] text-slate-300 leading-relaxed">{p.signTrait}</p>
      </div>

      {p.reigouNote && (
        <div className="rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/30 p-3">
          <div className="text-[10px] font-bold text-fuchsia-300 mb-1 flex items-center gap-1">
            <Moon size={11} /> 霊合星人の特性
          </div>
          <p className="text-[13px] text-fuchsia-100/90 leading-relaxed">{p.reigouNote}</p>
        </div>
      )}
    </div>
  );
};
