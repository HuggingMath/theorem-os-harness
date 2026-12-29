import {
  firstSolveXp,
  practiceBadgeGoals,
  practiceRewardRules,
  type CommunitySubmission,
  type PracticeAttempt,
  type PracticeBadge,
  type PracticeProblem,
  type PracticeRewards,
} from './communityTypes';

export const trainingDay = (time: number) => Math.floor((time + 8 * 3_600_000) / 86_400_000);

// Rebuild from the user's private verdicts. The first successful check earns the credit even
// if retries finish out of order. Its submission date determines the UTC+8 daily bonus.
export function practiceRewards(
  attempts: CommunitySubmission[],
  exercises: ReadonlyMap<string, { problem: PracticeProblem; digest: string }>,
  recent: PracticeAttempt[],
  now: number,
): PracticeRewards {
  const events = attempts.filter(
    ({ status, practice, taskId }) =>
      practice?.digest &&
      !practice.reference &&
      !practice.interrupted &&
      !practice.contestId &&
      !practice.virtualContestId &&
      (status === 'accepted' || status === 'rejected') &&
      exercises.get(taskId)?.digest === practice.digest,
  );
  events.sort(
    (a, b) =>
      (a.checkedAt ?? a.submittedAt).localeCompare(b.checkedAt ?? b.submittedAt) ||
      a.submittedAt.localeCompare(b.submittedAt) ||
      (a.practice?.attemptOrder ?? 0) - (b.practice?.attemptOrder ?? 0) ||
      a.id.localeCompare(b.id),
  );
  const visible = new Set(recent.map(item => item.id));
  const solved = new Set<string>();
  const failed = new Set<string>();
  const days = new Set<number>();
  const topics = new Map<PracticeProblem['topic'], number>();
  const progress: PracticeRewards['progress'] = {
    first: 0,
    comeback: 0,
    advanced: 0,
    explorer: 0,
    specialist: 0,
    ten: 0,
    sevenDays: 0,
    hundred: 0,
  };
  const receipts: PracticeRewards['recent'] = {};
  let xp = 0;
  let level = 1;
  let levelStart = 0;
  let nextLevel: number = practiceRewardRules.levelStep;
  for (const event of events) {
    const { taskId, id } = event;
    if (solved.has(taskId)) continue;
    if (event.status === 'rejected') {
      failed.add(taskId);
      continue;
    }
    const { topic, difficulty } = exercises.get(taskId)!.problem;
    const day = trainingDay(Date.parse(event.submittedAt));
    const dailyBonus = !days.has(day);
    const earned = firstSolveXp(difficulty) + (dailyBonus ? practiceRewardRules.dailyBonus : 0);
    days.add(day);
    solved.add(taskId);
    const depth = (topics.get(topic) ?? 0) + 1;
    topics.set(topic, depth);
    const badges: PracticeBadge[] = [];
    const advance = (key: PracticeBadge, amount: number) => {
      const goal = practiceBadgeGoals[key];
      if (progress[key] >= goal) return;
      progress[key] = Math.min(goal, Math.max(progress[key], amount));
      if (progress[key] === goal) badges.push(key);
    };
    advance('first', solved.size);
    if (failed.has(taskId)) advance('comeback', 1);
    if (difficulty >= practiceRewardRules.advancedFrom) advance('advanced', 1);
    advance('explorer', topics.size);
    advance('specialist', depth);
    advance('ten', solved.size);
    advance('sevenDays', days.size);
    advance('hundred', solved.size);
    xp += earned;
    const previousLevel = level;
    while (xp >= nextLevel) {
      levelStart = nextLevel;
      level++;
      nextLevel += practiceRewardRules.levelStep * level;
    }
    if (visible.has(id)) {
      receipts[id] = { xp: earned, dailyBonus, levelUp: level > previousLevel ? level : undefined, badges };
    }
  }
  return { xp, level, levelStart, nextLevel, bonusClaimed: days.has(trainingDay(now)), progress, recent: receipts };
}
