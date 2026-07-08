import type { BirthdayValue } from "../components/DateWheelPicker";
import type { DirectionValue } from "./direction";
import { formatDirection } from "./direction";
import type { GenderValue } from "./gender";
import type { LeisureValue } from "./leisure";
import { formatLeisure } from "./leisure";
import type { SceneValue } from "./scene";
import { formatScene } from "./scene";
import type { SeasonValue } from "./season";
import { formatSeason } from "./season";
import { DAY_MASTER_MAP } from "./dayMaster";
import {
  createPushRecord,
  getPushRecord,
  hasRecordedPush,
  type PushHistory,
  type PushRecord,
} from "./pushHistory";
import { buildEngineProfileInput } from "../utils/yongShenInput";
import { pickYongShenAction } from "../utils/yongShenActionPicker";
import { formatDateKey } from "../utils/yongShenCalendar";
import { buildEngineSeed } from "../engine/seededRandom";
import {
  calculateDailyYongShen,
  type EngineOutput,
  type WuXing,
  type YongShenOutput,
} from "../utils/yongShenEngine";

const ELEMENT_TONE: Record<
  WuXing,
  { favorable: string; caution: string; action: string }
> = {
  木: {
    favorable: "生发与规划",
    caution: "固执己见",
    action: "先梳理再行动，留出转圜余地",
  },
  火: {
    favorable: "表达与推进",
    caution: "急躁冒进",
    action: "重要事项上午决断，午后收敛锋芒",
  },
  土: {
    favorable: "守成与落实",
    caution: "拖延观望",
    action: "把一件小事做完整，胜过同时开多个头",
  },
  金: {
    favorable: "取舍与执行",
    caution: "言辞过刚",
    action: "该断则断，但留一句余地给自己",
  },
  水: {
    favorable: "观察与变通",
    caution: "情绪起伏",
    action: "先收集信息，再定方向",
  },
};

const BALANCED_TONE = {
  favorable: "守中与平衡",
  caution: "过度用力",
  action: "维持日常节奏，不必刻意偏倚某一五行",
};

export type AdviceProfile = {
  userDayStem: string;
  birthday: BirthdayValue;
  shichenId: string;
  gender: GenderValue;
  fortunateYear: number;
  season: SeasonValue;
  direction: DirectionValue;
  scene: SceneValue;
  leisure: LeisureValue;
};

export type DailyYongShenAdvice = {
  wuXing: YongShenOutput;
  /** 词条表选出的具体动作，展示在「今天你要」下方 */
  action: string | null;
  title: string;
  summary: string;
  detail: string;
  engine: EngineOutput;
};

function buildEngineSeedForProfile(date: Date, profile: AdviceProfile): string {
  const input = buildEngineProfileInput(
    profile.birthday,
    profile.shichenId,
    profile.gender,
    profile.fortunateYear,
    profile.season,
    profile.direction,
  );

  return buildEngineSeed(formatDateKey(date), {
    birthYear: input.birthYear,
    birthMonth: input.birthMonth,
    birthDay: input.birthDay,
    birthHour: input.birthHour,
    successfulYear: input.successfulYear,
    comfortableSeason: input.comfortableSeason,
    favoriteDirection: input.favoriteDirection,
  });
}

function buildActionSeed(date: Date, profile: AdviceProfile): string {
  const dateKey = formatDateKey(date);
  return [
    dateKey,
    profile.userDayStem,
    profile.gender,
    profile.scene,
    profile.leisure,
  ].join(":");
}

function resolveYongShenAction(
  date: Date,
  profile: AdviceProfile,
  wuXing: YongShenOutput,
): string | null {
  return pickYongShenAction({
    yongShen: wuXing,
    gender: profile.gender,
    date,
    scene: profile.scene,
    leisure: profile.leisure,
    seed: buildActionSeed(date, profile),
  });
}

export function resolveDailyYongShenEngine(
  date: Date,
  profile: AdviceProfile,
): EngineOutput {
  const input = buildEngineProfileInput(
    profile.birthday,
    profile.shichenId,
    profile.gender,
    profile.fortunateYear,
    profile.season,
    profile.direction,
  );

  return calculateDailyYongShen(
    input,
    date,
    buildEngineSeedForProfile(date, profile),
  );
}

export function resolveDailyYongShen(
  date: Date,
  profile: AdviceProfile,
): YongShenOutput {
  return resolveDailyYongShenEngine(date, profile).todayYongShen;
}

export function adviceFromPushRecord(record: PushRecord): DailyYongShenAdvice {
  return {
    wuXing: record.yongShen,
    action: record.action ?? null,
    title: record.title,
    summary: record.summary,
    detail: record.detail,
    engine: {
      todayYongShen: record.yongShen,
      wuXingAdvise: record.detail.split("\n")[0] ?? "",
    } as EngineOutput,
  };
}

export function snapshotFromAdvice(advice: DailyYongShenAdvice): PushRecord {
  return createPushRecord({
    yongShen: advice.wuXing,
    action: advice.action ?? undefined,
    title: advice.title,
    summary: advice.summary,
    detail: advice.detail,
  });
}

export function getDailyYongShenAdvice(
  date: Date,
  profile: AdviceProfile,
  pushRecords?: PushHistory,
): DailyYongShenAdvice {
  if (pushRecords && hasRecordedPush(date, pushRecords)) {
    const record = getPushRecord(date, pushRecords);
    if (record) {
      return adviceFromPushRecord(record);
    }
  }

  return computeDailyYongShenAdvice(date, profile);
}

/** 实时计算（不读推送快照） */
export function computeDailyYongShenAdvice(
  date: Date,
  profile: AdviceProfile,
): DailyYongShenAdvice {
  const engine = resolveDailyYongShenEngine(date, profile);
  const wuXing = engine.todayYongShen;
  const tone = wuXing === "均衡" ? BALANCED_TONE : ELEMENT_TONE[wuXing];
  const userElement = DAY_MASTER_MAP[profile.userDayStem]?.element ?? wuXing;
  const month = date.getMonth() + 1;
  const day = date.getDate();

  const summary =
    wuXing === "均衡"
      ? `今日五行盘面均衡，宜${tone.favorable}，忌${tone.caution}。`
      : `今日${wuXing}气主事，宜${tone.favorable}，忌${tone.caution}。`;

  const detail = [
    engine.wuXingAdvise,
    wuXing === "均衡"
      ? `与你${profile.userDayStem}${userElement}命盘相映，${tone.action}。`
      : `与你${profile.userDayStem}${userElement}命盘相映，${tone.action}。`,
    `你偏好的${formatSeason(profile.season)}季能量，可在${formatScene(profile.scene)}场景中顺势发挥。`,
    `休闲时不妨选择${formatLeisure(profile.leisure)}，并向${formatDirection(profile.direction)}活动动线靠拢。`,
  ].join("\n");

  const action = resolveYongShenAction(date, profile, wuXing);

  return {
    wuXing,
    action,
    title: `${month}月${day}日每日用神`,
    summary,
    detail,
    engine,
  };
}
