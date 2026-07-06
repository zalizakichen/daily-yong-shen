import catalog from "./yongShenActionCatalog.json";

type YongShenOutput = "金" | "木" | "水" | "火" | "土" | "均衡";
type DayTypeLabel =
  | "首个工作日"
  | "正常工作日"
  | "最后一个工作日"
  | "节假日";

type CatalogAction = { text: string; weight: number };
type CatalogRow = {
  yongShen: string;
  gender: string;
  dayType: string;
  scene: string;
  leisure: string;
  actions: CatalogAction[];
};

const SCENE_LABEL: Record<string, string> = {
  home: "居家",
  office: "办公室",
  field: "外勤",
  campus: "校园",
};

const LEISURE_LABEL: Record<string, string> = {
  social: "聚会社交",
  outdoor: "运动郊游",
  home: "居家放松",
};

const GENDER_LABEL: Record<string, string> = {
  male: "男",
  female: "女",
  男: "男",
  女: "女",
};

function resolveDayType(date: Date): DayTypeLabel {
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

function findCatalogRow(input: {
  yongShen: YongShenOutput;
  gender: string;
  date: Date;
  scene: string;
  leisure: string;
}): CatalogRow | null {
  const dayType = resolveDayType(input.date);
  const sceneLabel = SCENE_LABEL[input.scene] ?? input.scene;
  const leisureLabel = LEISURE_LABEL[input.leisure] ?? input.leisure;
  const genderLabel = GENDER_LABEL[input.gender];
  const genderLabels = genderLabel ? [genderLabel] : ["男", "女"];

  const rows = (catalog as { rows: CatalogRow[] }).rows;
  let best: CatalogRow | null = null;
  let bestScore = -1;

  for (const label of genderLabels) {
    for (const row of rows) {
      if (row.yongShen !== input.yongShen) continue;
      if (!fieldMatches(row.gender, label)) continue;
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

function weightedPickAction(
  actions: CatalogAction[],
  random: () => number,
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

function createSeededRandom(seed: string): () => number {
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
  gender: string;
  date: Date;
  scene: string;
  leisure: string;
  seed: string;
}): string | null {
  const row = findCatalogRow(input);
  if (!row) return null;
  return weightedPickAction(row.actions, createSeededRandom(input.seed));
}
