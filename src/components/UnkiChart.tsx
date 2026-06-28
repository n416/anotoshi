import React from 'react';
import {
  ComposedChart, Area, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  ReferenceArea, ReferenceLine, Scatter,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { Rokusei, UnkiPhase } from '../utils/rokuseiEngine';
import { getUnkiForYear } from '../utils/rokuseiEngine';

export type ChartSeries = { name: string; profile: Rokusei; color: string; dashed?: boolean };

type Props = {
  primary: ChartSeries;          // 自分（塗りエリア＋大殺界帯）
  others?: ChartSeries[];        // お相手（色付きライン）
  centerYear: number;            // グラフの中心（通常は今年）
  span?: number;                 // 中心から前後何年表示するか（既定6 → 13年分）
};

type Row = {
  year: number;
  level: number;             // 自分の運気レベル
  unki: UnkiPhase;           // 自分の運気
  dangerLevel: number | null;
  isDai: boolean;
  [key: string]: unknown;    // p0,p1... = お相手のレベル / u0,u1... = お相手の運気
};

export const UnkiChart: React.FC<Props> = ({ primary, others = [], centerYear, span = 6 }) => {
  const fromYear = centerYear - span;
  const toYear = centerYear + span;

  const data: Row[] = [];
  for (let y = fromYear; y <= toYear; y++) {
    const su = getUnkiForYear(primary.profile, y);
    const isDanger = su.isDaisatsukai || su.isChusatsukai;
    const row: Row = {
      year: y,
      level: su.level,
      unki: su,
      dangerLevel: isDanger ? su.level : null,
      isDai: su.isDaisatsukai,
    };
    others.forEach((o, i) => {
      const u = getUnkiForYear(o.profile, y);
      row[`p${i}`] = u.level;
      row[`u${i}`] = u;
    });
    data.push(row);
  }

  // 自分の大殺界の年（連続帯）を ReferenceArea で描く
  const bands: { from: number; to: number }[] = [];
  data.forEach((row, i) => {
    if (row.isDai) {
      const prev = bands[bands.length - 1];
      if (prev && data[i - 1]?.isDai) prev.to = row.year;
      else bands.push({ from: row.year, to: row.year });
    }
  });

  const allSeries = [primary, ...others];

  return (
    <div className="bg-slate-950/80 border border-slate-700/50 rounded-2xl p-3 md:p-4 shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/10 blur-[50px] rounded-full pointer-events-none" />
      <h3 className="text-xs md:text-sm font-bold text-slate-200 flex items-center gap-1.5 mb-3 relative z-10">
        <TrendingUp size={15} className="text-indigo-400" />
        運気グラフ（{fromYear}〜{toYear}年）
      </h3>

      <div className="w-full h-48 md:h-60 relative z-10">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 8, left: -24, bottom: 0 }}>
            <defs>
              <linearGradient id="unkiFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={primary.color} stopOpacity={0.6} />
                <stop offset="95%" stopColor={primary.color} stopOpacity={0.04} />
              </linearGradient>
            </defs>

            {/* 自分の大殺界の帯 */}
            {bands.map((b, i) => (
              <ReferenceArea key={i} x1={b.from} x2={b.to} y1={0} y2={100}
                fill="#ef4444" fillOpacity={0.12} stroke="#ef4444" strokeOpacity={0.25} />
            ))}

            {/* 今年のライン */}
            <ReferenceLine x={centerYear} stroke="#fbbf24" strokeDasharray="4 3" strokeWidth={1.5} />

            <XAxis dataKey="year" tick={{ fill: '#94a3b8', fontSize: 9 }} tickLine={false}
              axisLine={{ stroke: '#334155' }} interval={0} tickFormatter={(y) => `'${String(y).slice(2)}`} />
            <YAxis domain={[0, 100]} hide />

            <Tooltip
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }}
              cursor={{ stroke: '#64748b', strokeDasharray: '3 3' }}
              content={(props) => <UnkiTooltip {...props} series={allSeries} />}
            />

            {/* 自分＝塗りエリア */}
            <Area type="monotone" dataKey="level" name={primary.name}
              stroke={primary.color} strokeWidth={2.5} fill="url(#unkiFill)" />

            {/* お相手＝色付きライン（霊合のサブ運命星は点線） */}
            {others.map((o, i) => (
              <Line key={o.name} type="monotone" dataKey={`p${i}`} name={o.name}
                stroke={o.color} strokeWidth={o.dashed ? 1.6 : 2} dot={false}
                strokeDasharray={o.dashed ? '5 4' : undefined} />
            ))}

            {/* 自分の危険年の強調点 */}
            <Scatter dataKey="dangerLevel"
              shape={(p: { cx?: number; cy?: number; payload?: { isDai?: boolean } }) => {
                const { cx, cy, payload } = p;
                if (cx == null || cy == null) return <g />;
                const color = payload?.isDai ? '#ef4444' : '#f97316';
                return <circle cx={cx} cy={cy} r={4} fill={color} stroke="#0f172a" strokeWidth={1.5} />;
              }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* 凡例：人物 */}
      <div className="flex items-center justify-center flex-wrap gap-x-3 gap-y-1 mt-2 text-[9px] md:text-[10px] text-slate-300 relative z-10">
        {allSeries.map(s => (
          <span key={s.name} className="flex items-center gap-1">
            <span className={`w-3 border-t-2 ${s.dashed ? 'border-dashed' : ''}`} style={{ borderColor: s.color }} />{s.name}
          </span>
        ))}
      </div>
      {/* 凡例：記号 */}
      <div className="flex items-center justify-center gap-3 md:gap-4 mt-1 text-[9px] md:text-[10px] text-slate-400 relative z-10">
        <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-red-500/30 border border-red-500/40" />あなたの大殺界</span>
        <span className="flex items-center gap-1"><span className="w-3 border-t-2 border-dashed border-amber-400" />今年</span>
      </div>
    </div>
  );
};

const UnkiTooltip: React.FC<{ active?: boolean; payload?: readonly { payload?: Row }[]; series: ChartSeries[] }> = ({ active, payload, series }) => {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  if (!row) return null;
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 shadow-xl space-y-1">
      <div className="text-xs font-bold text-slate-200">{row.year}年</div>
      {series.map((s, i) => {
        const u = (i === 0 ? row.unki : row[`u${i - 1}`]) as UnkiPhase | undefined;
        if (!u) return null;
        const badge = u.isDaisatsukai ? '大殺界' : u.isChusatsukai ? '中殺界' : '';
        return (
          <div key={s.name} className="flex items-center gap-1.5 text-[11px]">
            <span className="w-2.5 h-0.5 rounded" style={{ backgroundColor: s.color }} />
            <span className="text-slate-400">{s.name}:</span>
            <span className={`font-bold ${u.isDaisatsukai ? 'text-red-300' : u.isChusatsukai ? 'text-orange-300' : 'text-slate-100'}`}>
              {u.name}{badge && `（${badge}）`}
            </span>
          </div>
        );
      })}
    </div>
  );
};
