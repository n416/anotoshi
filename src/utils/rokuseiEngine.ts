// ============================================================
// 六星占術エンジン (Rokusei Senjutsu Engine)
// ------------------------------------------------------------
// 四柱推命（干支暦）の「日柱の干支番号」と「年柱の十二支」だけを
// 抜き出して、六星占術の各種パラメータを算出する超軽量エンジン。
//
//  - 星数(運命数)   = 日柱の干支番号 (1〜60)
//  - 星人           = 日柱から導かれる空亡(天中殺)グループ
//  - プラス/マイナス = 年支(生まれ年の十二支)の陰陽
//  - 霊合星人        = 年支が自分の空亡の支に入っているか
//  - 運気(12周期)    = 年支と自分の星人の相対ズレ(mod12演算)
//
// 既存の meishiki.ts / rpgEngine.ts には依存しない（独立して使える）。
// ============================================================

import { Solar } from 'lunar-javascript';

// 十干・十二支（インデックス 0 起点）
const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// 6つの星人（星人インデックス 0〜5）
export type SeijinType = '土星人' | '金星人' | '火星人' | '天王星人' | '木星人' | '水星人';

// 星人インデックス順（干支番号の10区切りに対応）
// 1〜10:土 / 11〜20:金 / 21〜30:火 / 31〜40:天王 / 41〜50:木 / 51〜60:水
const SEIJIN_ORDER: SeijinType[] = ['土星人', '金星人', '火星人', '天王星人', '木星人', '水星人'];

// 星人ごとの空亡（天中殺）の十二支ペア。
// 星人インデックス s に対し 陽支=10-2s, 陰支=11-2s で計算できる。
//  土(0):戌亥 / 金(1):申酉 / 火(2):午未 / 天王(3):辰巳 / 木(4):寅卯 / 水(5):子丑
export const getKubouPair = (seijinIndex: number): [string, string] => {
  const yang = ZHI[(10 - 2 * seijinIndex + 12) % 12]; // 陽支(プラス側)
  const yin = ZHI[(11 - 2 * seijinIndex + 12) % 12];   // 陰支(マイナス側)
  return [yang, yin];
};

export type Sign = 'plus' | 'minus';

// --- 12 運命周期（運気） ---
// 種子→緑生→立花→健弱→達成→乱気→再会→財成→安定→陰影→停止→減退 → 種子…
export type UnkiPhase = {
  index: number;            // 0〜11
  name: string;             // 周期名
  kana: string;             // ふりがな
  rank: 'good' | 'caution' | 'normal' | 'bad'; // ざっくりした吉凶
  level: number;            // 運気グラフ用の高低 (0〜100)
  isDaisatsukai: boolean;   // 大殺界（陰影・停止・減退）か
  isChusatsukai: boolean;   // 中殺界（乱気）か
  isShosatsukai: boolean;   // 小殺界（健弱）か
  description: string;
};

const UNKI_TABLE: Omit<UnkiPhase, 'index'>[] = [
  { name: '種子', kana: 'たねこ', rank: 'good', level: 35, isDaisatsukai: false, isChusatsukai: false, isShosatsukai: false, description: '新しい物事をスタートさせるのに最適な、種まきの年。' },
  { name: '緑生', kana: 'りょくせい', rank: 'good', level: 55, isDaisatsukai: false, isChusatsukai: false, isShosatsukai: false, description: '物事が育ち成長していく時期。良い影響も悪い影響も倍化しやすい。' },
  { name: '立花', kana: 'りっか', rank: 'good', level: 75, isDaisatsukai: false, isChusatsukai: false, isShosatsukai: false, description: '基本的な方向性が定まる、非常に重要な開花の時期。' },
  { name: '健弱', kana: 'けんじゃく', rank: 'caution', level: 50, isDaisatsukai: false, isChusatsukai: false, isShosatsukai: true, description: '健康面に注意が必要な小殺界。無理は禁物。' },
  { name: '達成', kana: 'たっせい', rank: 'good', level: 95, isDaisatsukai: false, isChusatsukai: false, isShosatsukai: false, description: '目標や物事が達成・成就する充実の時期。運気の頂点。' },
  { name: '乱気', kana: 'らんき', rank: 'bad', level: 30, isDaisatsukai: false, isChusatsukai: true, isShosatsukai: false, description: '精神的なダメージを受けやすい中殺界。判断が乱れやすい。' },
  { name: '再会', kana: 'さいかい', rank: 'good', level: 60, isDaisatsukai: false, isChusatsukai: false, isShosatsukai: false, description: '良い運気が再び巡り始める復調の時期。' },
  { name: '財成', kana: 'ざいせい', rank: 'good', level: 80, isDaisatsukai: false, isChusatsukai: false, isShosatsukai: false, description: '金運・財運が満ちてくる実りの時期。' },
  { name: '安定', kana: 'あんてい', rank: 'normal', level: 65, isDaisatsukai: false, isChusatsukai: false, isShosatsukai: false, description: '現状維持が吉。落ち着いて足元を固める時期。' },
  { name: '陰影', kana: 'いんえい', rank: 'bad', level: 25, isDaisatsukai: true, isChusatsukai: false, isShosatsukai: false, description: '大殺界の入口。徐々に運気が陰り始める。新規の決断は控える。' },
  { name: '停止', kana: 'ていし', rank: 'bad', level: 8, isDaisatsukai: true, isChusatsukai: false, isShosatsukai: false, description: '大殺界の底。最もエネルギーが停滞する。守りに徹する年。' },
  { name: '減退', kana: 'げんたい', rank: 'bad', level: 18, isDaisatsukai: true, isChusatsukai: false, isShosatsukai: false, description: '大殺界の出口。徐々に運気が回復に向かうが油断は禁物。' },
];

export type Rokusei = {
  year: number;
  month: number;
  day: number;
  // 元になった干支
  yearGanZhi: string;   // 年柱（立春切替の四柱推命準拠）
  dayGanZhi: string;    // 日柱
  yearBranch: string;   // 年支
  // 六星占術パラメータ
  seishu: number;       // 星数（運命数 1〜60）= 日柱の干支番号
  seijinIndex: number;  // 星人インデックス 0〜5
  seijin: SeijinType;   // 星人
  sign: Sign;           // プラス / マイナス
  signLabel: '＋' | '－';
  kubou: [string, string];   // 自分の空亡（天中殺）の十二支ペア
  isReigou: boolean;    // 霊合星人か
  reigouPartner: SeijinType | null; // 霊合星人のときに併せ持つ「対極の星人」
  fullName: string;     // 表示用フルネーム（例: 「火星人＋(霊合)」）
  logs: string[];
};

/** 干支文字列（例 "甲子"）から六十干支番号 1〜60 を返す */
export const ganZhiToNumber = (ganzhi: string): number => {
  const g = GAN.indexOf(ganzhi.charAt(0));
  const z = ZHI.indexOf(ganzhi.charAt(1));
  if (g < 0 || z < 0) return -1;
  for (let k = 0; k < 6; k++) {
    const n = g + 10 * k; // n ≡ g (mod 10)
    if (n % 12 === z) return n + 1; // 1 起点
  }
  return -1;
};

/**
 * 生年月日から六星占術プロファイルを算出する。
 * 時間は不要（六星占術は日柱と年柱しか使わない）。
 */
export const calculateRokusei = (year: number, month: number, day: number): Rokusei => {
  // 正午で固定（時柱は使わないため任意。日付境界の揺れを避けるだけ）
  const solar = Solar.fromYmdHms(year, month, day, 12, 0, 0);
  const baZi = solar.getLunar().getEightChar();

  const yearGanZhi = baZi.getYear(); // 立春切替の年柱（四柱推命準拠）
  const dayGanZhi = baZi.getDay();
  const yearBranch = yearGanZhi.charAt(1);

  // 星数 = 日柱の干支番号
  const seishu = ganZhiToNumber(dayGanZhi);
  // 星人 = 干支番号を10区切りにしたグループ
  const seijinIndex = Math.floor((seishu - 1) / 10);
  const seijin = SEIJIN_ORDER[seijinIndex];

  // プラス/マイナス = 年支の陰陽（子寅辰午申戌=陽=＋ / 丑卯巳未酉亥=陰=－）
  const yearBranchIdx = ZHI.indexOf(yearBranch);
  const sign: Sign = yearBranchIdx % 2 === 0 ? 'plus' : 'minus';

  // 空亡（天中殺）ペア
  const kubou = getKubouPair(seijinIndex);

  // 霊合星人 = 年支が自分の空亡ペアに含まれる
  const isReigou = kubou.includes(yearBranch);
  // 霊合星人は「対極の星人」（インデックス+3）を併せ持つ
  //   土↔天王 / 金↔木 / 火↔水
  const reigouPartner = isReigou ? SEIJIN_ORDER[(seijinIndex + 3) % 6] : null;

  const signLabel = sign === 'plus' ? '＋' : '－';
  const fullName = `${seijin}${signLabel}${isReigou ? '（霊合星人）' : ''}`;

  const logs = [
    `年柱: ${yearGanZhi} / 日柱: ${dayGanZhi}`,
    `星数(運命数): ${seishu}`,
    `星人: ${seijin}（空亡: ${kubou[0]}${kubou[1]}）`,
    `陰陽: 年支「${yearBranch}」は${sign === 'plus' ? '陽 → プラス(＋)' : '陰 → マイナス(－)'}`,
    isReigou
      ? `霊合星人: 年支「${yearBranch}」が空亡に該当 → ${seijin}＋${reigouPartner}の二面性`
      : `霊合星人: 非該当`,
  ];

  return {
    year, month, day,
    yearGanZhi, dayGanZhi, yearBranch,
    seishu, seijinIndex, seijin,
    sign, signLabel, kubou, isReigou, reigouPartner,
    fullName, logs,
  };
};

/**
 * 指定した「年」における運気（12周期）を算出する。
 *
 * 基準: 自分の星人(±)の代表支の年は必ず「停止(index 10)」になる。
 *   代表支 = プラス:陽支(10-2s) / マイナス:陰支(11-2s)
 *   運気index = mod12( その年の年支index − 代表支index + 10 )
 * （2026=午年の公式運気「火星人＋=停止 / 火星人−=陰影 / 天王星人−=減退」で検証済み）
 */
export const getUnkiForYear = (profile: Rokusei, targetYear: number): UnkiPhase => {
  // その年の年支（立春切替）。年運も四柱推命の年柱に合わせる。
  const solar = Solar.fromYmdHms(targetYear, 7, 1, 12, 0, 0); // 立春後で固定
  const yearBranchOfTarget = solar.getLunar().getEightChar().getYear().charAt(1);
  const yearIdx = ZHI.indexOf(yearBranchOfTarget);

  const s = profile.seijinIndex;
  const anchorIdx = profile.sign === 'plus'
    ? (10 - 2 * s + 12) % 12   // 陽支
    : (11 - 2 * s + 12) % 12;  // 陰支

  const phaseIndex = (((yearIdx - anchorIdx + 10) % 12) + 12) % 12;
  return { index: phaseIndex, ...UNKI_TABLE[phaseIndex] };
};

/**
 * 霊合星人の「サブ運命星（対極の星人）」を表すプロファイルを返す。
 * これを getUnkiForYear に渡すと、サブ星人の運気サイクルが得られる。
 * （サブの運気はメインの運気と必ず6つズレる：再会↔種子, 減退↔乱気 など。公式記述で検証済み）
 * 霊合星人でなければ null。
 */
export const getReigouSubProfile = (profile: Rokusei): Rokusei | null => {
  if (!profile.isReigou || profile.reigouPartner == null) return null;
  const subIndex = (profile.seijinIndex + 3) % 6;
  return {
    ...profile,
    seijinIndex: subIndex,
    seijin: profile.reigouPartner,
    kubou: getKubouPair(subIndex),
    isReigou: false,
    reigouPartner: null,
  };
};

/** 12年分の運気グラフ用データ（targetYear を含む過去・未来の運気推移） */
export const getUnkiTimeline = (
  profile: Rokusei,
  fromYear: number,
  toYear: number
): { year: number; unki: UnkiPhase }[] => {
  const out: { year: number; unki: UnkiPhase }[] = [];
  for (let y = fromYear; y <= toYear; y++) {
    out.push({ year: y, unki: getUnkiForYear(profile, y) });
  }
  return out;
};

// ============================================================
// 性格診断
// ============================================================

export type Personality = {
  catch: string;   // キャッチコピー
  base: string;    // その星人の基本性格
  plus: string;    // プラス(＋)の傾向
  minus: string;   // マイナス(－)の傾向
};

const PERSONALITY: Record<SeijinType, Personality> = {
  土星人: {
    catch: '誇り高き孤高の理論派',
    base: '天性のプライドと正義感を持ち、妥協を許さず「あるべき姿」を追い求める努力家。地道に積み上げる堅実さと忍耐力が武器で、信念を曲げない芯の強さがあります。',
    plus: '＋は非常にストイックで自立心が強く、目標に向かって黙々と突き進むタイプ。リーダーとして人を引っ張る力があります。',
    minus: '－は内向的で自分の精神世界を大切にし、思慮深く慎重。一人の時間からエネルギーを得る、職人気質な一面があります。',
  },
  金星人: {
    catch: '人を惹きつける華やかな表現者',
    base: '明るく社交的で、人を惹きつける華やかさを持つ表現派。サービス精神が旺盛で、場を明るくする愛され体質。感性が豊かで美的センスにも優れます。',
    plus: '＋はとにかく陽気でフットワークが軽く、新しい世界へ飛び込む行動力があります。',
    minus: '－はおっとりと優しく、面倒見がよい家庭的なタイプ。周囲への気配り上手です。',
  },
  火星人: {
    catch: '情熱と直感のパイオニア',
    base: '情熱と行動力にあふれ、直感を信じて道を切り拓くパイオニア。好き嫌いがはっきりしており、興味を持ったことには一気に突き進む瞬発力が魅力です。',
    plus: '＋は大胆不敵でスケールが大きく、リスクを恐れず勝負に出るカリスマ性があります。',
    minus: '－は繊細で情に厚く、独自の感性と美意識を持つロマンチスト。粘り強さも備えます。',
  },
  天王星人: {
    catch: '愛情深い天性の人気者',
    base: '人との繋がりを何より大切にする、愛情深く面倒見のよい星。誰とでも打ち解ける親しみやすさと、独特の自由な感性を併せ持ちます。',
    plus: '＋はとにかく明るく、周囲を元気にするムードメーカー。フレンドリーで世話好きです。',
    minus: '－はプラスより家庭的で、身近な人を守る意識が強いタイプ。堅実で現実的な一面もあります。',
  },
  木星人: {
    catch: '面倒見抜群の親分肌',
    base: '面倒見がよく、義理人情に厚い親分肌のリーダータイプ。スケールが大きく包容力があり、人を育て・まとめることに長けています。困っている人を放っておけない優しさが魅力です。',
    plus: '＋は堂々として度量が大きく、多くの人から慕われる統率力があります。',
    minus: '－は穏やかで気配り上手。縁の下の力持ちとして周囲を支える誠実さがあります。',
  },
  水星人: {
    catch: '自力で道を拓く知性派',
    base: '自立心が強く、自らの力で運命を切り拓く星。頭の回転が速く合理的で、計算高い一面と情の深さを併せ持つ、現実的な戦略家です。',
    plus: '＋は並外れた決断力と行動力を持つカリスマで、ビジネスの才能は12タイプ随一。',
    minus: '－は静かな知性と粘り強さを持ち、コツコツと実利を積み上げる堅実派です。',
  },
};

/** 星人プロファイルから性格診断テキストを取得 */
export const getPersonality = (profile: Rokusei): Personality & { signTrait: string; reigouNote: string | null } => {
  const p = PERSONALITY[profile.seijin];
  return {
    ...p,
    signTrait: profile.sign === 'plus' ? p.plus : p.minus,
    reigouNote: profile.isReigou
      ? `霊合星人のあなたは、メインの「${profile.seijin}」とサブの「${profile.reigouPartner}」という二つの運命星を併せ持つ特別な人。両星の性質が絡み合い、表と裏で異なる二つの顔を持ちます。多才で魅力的な反面、感情の起伏が大きく波乱に富みやすいのが特徴です。`
      : null,
  };
};

// ============================================================
// 相性診断（グループ相性モデル）
// ============================================================
// 土金天グループ（土星人・金星人・天王星人）／ 火木水グループ（火星人・木星人・水星人）
// 同じ星人=最高 / 同グループ=良い / 異グループ=要努力

const SEIJIN_GROUP: Record<SeijinType, '土金天' | '火木水'> = {
  土星人: '土金天', 金星人: '土金天', 天王星人: '土金天',
  火星人: '火木水', 木星人: '火木水', 水星人: '火木水',
};

export type AishoRank = 'best' | 'good' | 'caution';

export type AishoResult = {
  rank: AishoRank;
  stars: string;     // ◎◎ / ◎ / △ などの記号
  label: string;
  description: string;
  groupA: string;
  groupB: string;
  sameGroup: boolean;
};

export const getAisho = (a: Rokusei, b: Rokusei): AishoResult => {
  const groupA = SEIJIN_GROUP[a.seijin];
  const groupB = SEIJIN_GROUP[b.seijin];
  const sameGroup = groupA === groupB;
  const sameSeijin = a.seijin === b.seijin;

  if (sameSeijin) {
    return {
      rank: 'best', stars: '◎◎', label: '最高の相性', groupA, groupB, sameGroup: true,
      description: `同じ${a.seijin}同士。価値観やペースが自然と噛み合い、深く理解し合える共鳴の関係です。${a.sign === b.sign ? '同じ陰陽なので似た者同士で居心地は抜群。' : '陰陽が異なるため、足りない部分を補い合えます。'}`,
    };
  }
  if (sameGroup) {
    return {
      rank: 'good', stars: '◎', label: '良い相性', groupA, groupB, sameGroup: true,
      description: `${a.seijin}と${b.seijin}はどちらも「${groupA}グループ」。本質的な感覚が近く、一緒にいて楽な相性です。自然体で長く良い関係を築けます。`,
    };
  }
  return {
    rank: 'caution', stars: '△', label: '要努力の相性', groupA, groupB, sameGroup: false,
    description: `${a.seijin}（${groupA}グループ）と${b.seijin}（${groupB}グループ）は異なるグループ。価値観やリズムが違うため、最初は戸惑うことも。お互いの違いを尊重し歩み寄れば、刺激し合える関係になれます。`,
  };
};
