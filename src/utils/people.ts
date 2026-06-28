// 登録した「お相手」（複数人）の管理ユーティリティ

export type Person = {
  id: string;
  name: string;   // A, B, C... の自動命名
  year: number;
  month: number;
  day: number;
};

// 自分＝インディゴ。お相手はこのパレットを順番に使う。
export const SELF_COLOR = '#818cf8';
export const PERSON_COLORS = [
  '#34d399', // emerald
  '#f472b6', // pink
  '#fbbf24', // amber
  '#22d3ee', // cyan
  '#a78bfa', // violet
  '#fb923c', // orange
  '#4ade80', // green
  '#f87171', // red
];
export const personColor = (i: number) => PERSON_COLORS[i % PERSON_COLORS.length];

// 既存の名前と重複しない最小のアルファベットを割り当てる（削除で空いた文字を再利用）
export const nextPersonName = (people: Person[]): string => {
  for (let i = 0; i < 26; i++) {
    const c = String.fromCharCode(65 + i);
    if (!people.some(p => p.name === c)) return c;
  }
  return `#${people.length + 1}`;
};

const KEY = 'rokusei_people';

export const loadPeople = (): Person[] => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) as Person[] : [];
  } catch {
    return [];
  }
};

export const savePeople = (people: Person[]) =>
  localStorage.setItem(KEY, JSON.stringify(people));
