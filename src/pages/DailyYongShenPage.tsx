import { useEffect, useMemo, useState } from "react";
import WelcomeBackActions from "../components/WelcomeBackActions";
import TypewriterText from "../components/TypewriterText";
import type { BirthdayValue } from "../components/DateWheelPicker";
import {
  getDailyYongShenAdvice,
  type AdviceProfile,
} from "../data/dailyYongShenAdvice";
import type { PushHistory } from "../data/pushHistory";
import type { DirectionValue } from "../data/direction";
import type { GenderValue } from "../data/gender";
import type { LeisureValue } from "../data/leisure";
import type { SceneValue } from "../data/scene";
import type { SeasonValue } from "../data/season";
import { calculateBazi } from "../utils/bazi";

const YONG_SHEN_DESCRIPTION: Record<string, string> = {
  木: "木主仁，东方之气--《三命通会》，通常与春季、肝、目、数字三和八等元素相联系。木为生发条达之气，亲植食酸、学习新知、舒张通达、清肝明目，则木气充盈。",
  火: "火主礼，南方之气--《三命通会》，通常与夏季、热量、心、数字二和七等元素相联系。火为奔放热烈之气，亲红食苦、发散表达、感染他人，则火气旺盛。",
  土: "土主信，中央之气--《三命通会》，通常与东北、西南、沙石、脾胃、储藏、数字五和十等元素相联系。土为包容稳固之气，亲黄食甘、归纳整理、储蓄沉淀，则土气稳定。",
  金: "金主义，西方之气--《三命通会》，通常与秋季、珠宝、肺、数字四和九等元素相联系。金为冷静肃杀之气，亲白食辛、决断坚毅、精准理性，则金气锐利。",
  水: "水主智，北方之气--《三命通会》，通常与寒冷、耳、周期、数字一和六等元素相联系。水为智慧流动之气，亲黑食咸、静谧思考、灵动从容，则水气绵绵。",
};

type Props = {
  userName: string;
  birthday: BirthdayValue;
  shichenId: string;
  gender: GenderValue;
  fortunateYear: number;
  season: SeasonValue;
  direction: DirectionValue;
  scene: SceneValue;
  leisure: LeisureValue;
  pushRecords: PushHistory;
  referenceDate?: Date;
  otherUserNames: string[];
  onSelectUser: (name: string) => void;
  onDeleteUser: (name: string) => void;
  onNewUser: () => void;
  onOpenProfileBazi: () => void;
  onOpenProfileSchedule: () => void;
  onOpenProfileCalendar: () => void;
  onOpenProfileCalibration: () => void;
};

export default function DailyYongShenPage({
  userName,
  birthday,
  shichenId,
  gender,
  fortunateYear,
  season,
  direction,
  scene,
  leisure,
  pushRecords,
  referenceDate,
  otherUserNames,
  onSelectUser,
  onDeleteUser,
  onNewUser,
  onOpenProfileBazi,
  onOpenProfileSchedule,
  onOpenProfileCalendar,
  onOpenProfileCalibration,
}: Props) {
  const [now, setNow] = useState(() => referenceDate ?? new Date());

  useEffect(() => {
    if (referenceDate) {
      setNow(referenceDate);
      return;
    }
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 60000);
    return () => window.clearInterval(timer);
  }, [referenceDate]);

  const prompt = userName
    ? `日月光华，旦复旦兮\n${userName}，今天你要`
    : "日月光华，旦复旦兮\n今天你要";

  const adviceProfile: AdviceProfile = useMemo(
    () => ({
      userDayStem: calculateBazi(birthday, shichenId).dayStem,
      birthday,
      shichenId,
      gender,
      fortunateYear,
      season,
      direction,
      scene,
      leisure,
    }),
    [
      birthday,
      shichenId,
      gender,
      fortunateYear,
      season,
      direction,
      scene,
      leisure,
    ],
  );

  const advice = useMemo(
    () => getDailyYongShenAdvice(now, adviceProfile, pushRecords),
    [now, adviceProfile, pushRecords],
  );

  return (
    <div className="page welcome-back-page daily-yong-shen-page">
      <main className="page-main page-main--welcome-back">
        <div className="welcome-back-hero">
          <TypewriterText
            text={prompt}
            className="typewriter-title typewriter-title--multiline typewriter-title--welcome-back"
          />

          <p className="daily-yong-shen-result" aria-live="polite">
            {advice.action ?? advice.wuXing}
          </p>

          {YONG_SHEN_DESCRIPTION[advice.wuXing] ? (
            <p className="daily-yong-shen-description">
              {YONG_SHEN_DESCRIPTION[advice.wuXing]}
            </p>
          ) : null}
        </div>

        <WelcomeBackActions
          userName={userName}
          otherUserNames={otherUserNames}
          onSelectUser={onSelectUser}
          onDeleteUser={onDeleteUser}
          onNewUser={onNewUser}
          onOpenProfileBazi={onOpenProfileBazi}
          onOpenProfileSchedule={onOpenProfileSchedule}
          onOpenProfileCalendar={onOpenProfileCalendar}
          onOpenProfileCalibration={onOpenProfileCalibration}
        />
      </main>
    </div>
  );
}
