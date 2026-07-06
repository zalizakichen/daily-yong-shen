import catalog from "../data/yongShenActionCatalog.json";
import type { GenderValue } from "../data/gender";
import type { LeisureValue } from "../data/leisure";
import type { SceneValue } from "../data/scene";
import type { YongShenOutput } from "../engine/types";

export type DayTypeLabel =
  | "首个工作日"
  | "正常工作日"
  | "最后一个工作日"
  | "节假日";

export type CatalogAction = { text: string; weight: number };

export type CatalogRow = {
  yongShen: string;
  gender: string;
  dayType: string;
  scene: string;
  leisure: string;
  actions: CatalogAction[];
};

type CatalogPayload = { version: number; rows: CatalogRow[] };

const SCENE_LABEL: Record<SceneValue, string> = {
  home: "居家",
  office: "办公室",
  field: "外勤",
  campus: "校园",
};

const LEISURE_LABEL: Record<LeisureValue, string> = {
  social: "聚会社交",
  outdoor: "运动郊游",
  home: "居家放松",
};

const GENDER_LABEL: Record<Exclude<GenderValue, "unset">, string> = {
  male: "男",
  female: "女",
};

export function resolveDayType(date: Date): DayTypeLabel {
  const weekday = date.getDay();
  if (weekday === 1) return "首个工作日";
  if (weekday === 5) return "最后一个工作日";
  if (weekday >= 2 && weekday <= 4) return "正常工作日";
  return "节假日";
}

function fieldMatches(rowValue: string, target: string): boolean {
  return rowValue === "ALL" || rowValue === target;
}

function specificity(row: CatalogRow): number {
  let score = 0;
  if (row.gender !== "ALL") score += 1;
  if (row.dayType !== "ALL") score += 1;
  if (row.scene !== "ALL") score += 1;
  if (row.leisure !== "ALL") score += 1;
  return score;
}

export function findCatalogRow(input: {
  yongShen: YongShenOutput;
  gender: GenderValue;
  date: Date;
  scene: SceneValue;
  leisure: LeisureValue;
}): CatalogRow | null {
  const dayType = resolveDayType(input.date);
  const sceneLabel = SCENE_LABEL[input.scene];
  const leisureLabel = LEISURE_LABEL[input.leisure];
  const genderLabels =
    input.gender === "unset" ? ["男", "女"] : [GENDER_LABEL[input.gender]];

  const rows = (catalog as CatalogPayload).rows;
  let best: CatalogRow | null = null;
  let bestScore = -1;

  for (const genderLabel of genderLabels) {
    for (const row of rows) {
      if (row.yongShen !== input.yongShen) continue;
      if (!fieldMatches(row.gender, genderLabel)) continue;
      if (!fieldMatches(row.dayType, dayType)) continue;
      if (!fieldMatches(row.scene, sceneLabel)) continue;
      if (!fieldMatches(row.leisure, leisureLabel)) continue;

      const score = specificity(row);
      if (score > bestScore) {
        best = row;
        bestScore = score;
      }
    }
    if (best) break;
  }

  return best;
}

export function weightedPickAction(
  actions: CatalogAction[],
  random: () => number = Math.random,
): string | null {
  if (actions.length === 0) return null;

  const total = actions.reduce((sum, item) => sum + item.weight, 0);
  if (total <= 0) return actions[0]?.text ?? null;

  let roll = random() * total;
  for (const item of actions) {
    roll -= item.weight;
    if (roll <= 0) return item.text;
  }

  return actions[actions.length - 1]?.text ?? null;
}

/** 基于日期与用户资料生成稳定随机数，保证同日同用户动作一致（快照写入前） */
export function createSeededRandom(seed: string): () => number {
  let state = 0;
  for (let i = 0; i < seed.length; i += 1) {
    state = (Math.imul(31, state) + seed.charCodeAt(i)) | 0;
  }
  if (state === 0) state = 1;

  return () => {
    state ^= state << 13;
    state ^= state >> 17;
    state ^= state << 5;
    return ((state >>> 0) % 1_000_000) / 1_000_000;
  };
}

export function pickYongShenAction(input: {
  yongShen: YongShenOutput;
  gender: GenderValue;
  date: Date;
  scene: SceneValue;
  leisure: LeisureValue;
  seed?: string;
}): string | null {
  const row = findCatalogRow(input);
  if (!row) return null;

  const random = input.seed
    ? createSeededRandom(input.seed)
    : Math.random;

  return weightedPickAction(row.actions, random);
}
