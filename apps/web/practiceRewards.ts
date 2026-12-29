import {
  firstSolveXp,
  practiceBadgeGoals,
  practiceRewardRules,
  type CommunitySubmission,
  type PracticeAttempt,
  type PracticeBadge,
  type PracticeCalibration,
  type PracticeProblem,
  type PracticeReceipt,
  type PracticeRewards,
} from './communityTypes';

export const trainingDay = (time: number) => Math.floor((time + 8 * 3_600_000) / 86_400_000);

export const trainingDate = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

// The editor previews the same first solve that the service settles from verified attempts.
export function projectFirstSolve(
  rewards: PracticeRewards,
  problem: PracticeProblem & { calibration?: PracticeCalibration },
  solvedToday = rewards.today.solved,
  retry = rewards.retries.includes(problem.id),
) {
  const { dailyGoal, dailyBonus, goalBonus, advancedFrom } = practiceRewardRules;
  const baseline = problem.calibration?.baseline ?? problem.difficulty;
  const first = solvedToday === 0;
  const goal = solvedToday + 1 === dailyGoal;
  const xp = firstSolveXp(baseline) + (first ? dailyBonus : 0) + (goal ? goalBonus : 0);
  // Use the catalog’s unique English topic name across locales and JSON round trips.
  const depth = (rewards.topicSolves[problem.topic.en] ?? 0) + 1;
  const progress = { ...rewards.progress };
  const badges: PracticeBadge[] = [];
  const advance = (key: PracticeBadge, amount = progress[key] + 1) => {
    const target = practiceBadgeGoals[key];
    if (progress[key] >= target) return;
    progress[key] = Math.min(target, Math.max(progress[key], amount));
    if (progress[key] === target) badges.push(key);
  };
  advance('first');
  if (retry) advance('comeback');
  if (baseline >= advancedFrom) advance('advanced');
  if (depth === 1) advance('explorer');
  advance('specialist', depth);
  advance('ten');
  if (first) advance('sevenDays');
  advance('hundred');
  const receipt: PracticeReceipt = {
    xp,
    dailyBonus: first,
    goalBonus: goal || undefined,
    levelUp: rewards.xp + xp >= rewards.nextLevel ? rewards.level + 1 : undefined,
    badges,
  };
  return { receipt, progress, depth };
}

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
  const days = new Map<number, number>();
  const today = trainingDay(now);
  const rewards: PracticeRewards = {
    xp: 0,
    level: 1,
    levelStart: 0,
    nextLevel: practiceRewardRules.levelStep,
    bonusClaimed: false,
    today: { solved: 0, xp: 0 },
    progress: { first: 0, comeback: 0, advanced: 0, explorer: 0, specialist: 0, ten: 0, sevenDays: 0, hundred: 0 },
    unlocked: {},
    topicSolves: {},
    retries: [],
    recent: {},
  };
  for (const event of events) {
    const { taskId, id } = event;
    if (solved.has(taskId)) continue;
    if (event.status === 'rejected') {
      failed.add(taskId);
      continue;
    }
    const { problem } = exercises.get(taskId)!;
    const day = trainingDay(Date.parse(event.submittedAt));
    const count = days.get(day) ?? 0;
    const { receipt, progress, depth } = projectFirstSolve(rewards, problem, count, failed.has(taskId));
    solved.add(taskId);
    days.set(day, count + 1);
    if (day === today) {
      rewards.today.solved++;
      rewards.today.xp += receipt.xp;
    }
    rewards.topicSolves[problem.topic.en] = depth;
    rewards.progress = progress;
    for (const badge of receipt.badges) rewards.unlocked[badge] = { taskId, date: trainingDate(day) };
    rewards.xp += receipt.xp;
    if (receipt.levelUp) {
      rewards.level = receipt.levelUp;
      rewards.levelStart = rewards.nextLevel;
      rewards.nextLevel += practiceRewardRules.levelStep * rewards.level;
    }
    if (visible.has(id)) rewards.recent[id] = receipt;
  }
  rewards.bonusClaimed = days.has(today);
  if (!rewards.progress.comeback) rewards.retries = [...failed];
  return rewards;
}
