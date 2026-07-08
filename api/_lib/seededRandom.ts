/** 基于字符串种子生成稳定随机数，保证同日同用户结果一致 */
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

export function buildEngineSeed(
  dateKey: string,
  profile: {
    birthYear: number;
    birthMonth: number;
    birthDay: number;
    birthHour: number;
    successfulYear: number;
    comfortableSeason: string;
    favoriteDirection: string;
  },
): string {
  return [
    dateKey,
    profile.birthYear,
    profile.birthMonth,
    profile.birthDay,
    profile.birthHour,
    profile.successfulYear,
    profile.comfortableSeason,
    profile.favoriteDirection,
  ].join(":");
}
