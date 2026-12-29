/** Shapes shared by the community service and the browser page; no runtime imports so the client bundle stays node-free. */
import type { WebEnvironment } from './shared';

export type CommunityTaskStatus = 'open' | 'solved' | 'withdrawn';
export type CommunitySubmissionStatus = 'queued' | 'checking' | 'accepted' | 'rejected' | 'late';
export type ResearchPlacement = {
  problemId: string;
  route: string;
  dependsOn: string[];
  english?: { title: string; route: string; description: string };
};
export type CommunityTask = {
  research?: ResearchPlacement;
  id: string;
  title: string;
  description: string;
  environment: WebEnvironment;
  prelude: string;
  statement: string;
  module: string;
  file: string;
  source: string;
  basePoints: number;
  openedAt: string;
  status: CommunityTaskStatus;
  tags: string[];
  submissions: number;
  solvedBy?: string;
  solvedAt?: string;
  solution?: string;
  points?: number;
  model?: string;
  harness?: string;
};
export type CommunitySubmission = {
  id: string;
  taskId: string;
  owner: string;
  model: string;
  harness: string;
  source: string;
  submittedAt: string;
  points: number;
  status: CommunitySubmissionStatus;
  reason?: string;
  checkedAt?: string;
  practice?: {
    digest: string;
    line?: number;
    interrupted?: boolean;
    reference?: number;
    contestId?: string;
    virtualContestId?: string;
    contestOrder?: number;
    attemptOrder?: number;
  };
};
export const practiceDifficulties: readonly number[] = [800, 1000, 1200, 1400, 1600, 1800, 2000];
export const practiceCalibrationRules = { minimum: 20, raiseAt: 25, lowerAt: 75 } as const;
export const practiceRewardRules = {
  regular: 20,
  advanced: 30,
  advancedFrom: 2000,
  dailyBonus: 10,
  dailyGoal: 3,
  goalBonus: 20,
  levelStep: 50,
} as const;
export function firstSolveXp(baseline: number) {
  return baseline >= practiceRewardRules.advancedFrom ? practiceRewardRules.advanced : practiceRewardRules.regular;
}
export const practiceBadgeGoals = {
  first: 1,
  comeback: 1,
  advanced: 1,
  explorer: 3,
  specialist: 5,
  ten: 10,
  sevenDays: 7,
  hundred: 100,
} as const;
export type PracticeBadge = keyof typeof practiceBadgeGoals;
export type PracticeReceipt = {
  xp: number;
  dailyBonus: boolean;
  goalBonus?: boolean;
  levelUp?: number;
  badges: PracticeBadge[];
};
export type PracticeRewards = {
  xp: number;
  level: number;
  levelStart: number;
  nextLevel: number;
  bonusClaimed: boolean;
  today: { solved: number; xp: number };
  progress: Record<PracticeBadge, number>;
  unlocked: Partial<Record<PracticeBadge, { taskId: string; date: string }>>;
  topicSolves: Record<string, number>;
  retries: string[];
  recent: Record<string, PracticeReceipt>;
};
export type PracticeCalibration = {
  baseline: number;
  sample?: { participants: number; firstPasses: number };
};
type PracticeText = { zh: string; en: string };
export type PracticeProblem = {
  id: string;
  source?: string;
  title: PracticeText;
  description: PracticeText;
  hint: PracticeText;
  topic: PracticeText;
  difficulty: number;
  statement: string;
  environment?: WebEnvironment;
  prelude?: string;
  contribution?: {
    author: string;
    authorId?: string;
    source: string;
    publishedAt: string;
    featured: boolean;
    mine: boolean;
    reported: boolean;
    reports?: PracticeReport[];
  };
};
export type PracticeReport = 'statement' | 'duplicate' | 'rights' | 'other';
export type PracticeFields = {
  title: string;
  description: string;
  topic: string;
  difficulty: number;
  hint: string;
  source: string;
  environment: WebEnvironment;
  prelude: string;
  statement: string;
  proof: string;
};
export type PracticeDraft = PracticeFields & {
  id: string;
  contestId?: string;
  revision: number;
  status: 'draft' | 'published' | 'withdrawn';
  updatedAt: string;
  check?: PracticeAttempt;
};
export type CommunityPlace = { rank: number; ahead?: { rank: number; problems: number } };

/** Resolve ties and the viewer's next place before the top-50 cutoff, for any one metric. */
export function communityRanks<T extends { name: string; mine: boolean }>(rows: T[], score: (row: T) => number) {
  let place = 0;
  const ranked: (T & CommunityPlace)[] = rows
    .sort((left, right) => score(right) - score(left) || left.name.localeCompare(right.name))
    .map((row, index) => {
      if (!index || score(rows[index - 1]!) !== score(row)) place = index + 1;
      return { ...row, rank: place };
    });
  const me = ranked.find(row => row.mine);
  if (me) {
    const ahead = ranked.findLast(row => score(row) > score(me));
    if (ahead) me.ahead = { rank: ahead.rank, problems: score(ahead) };
  }
  return ranked.filter(row => row.rank <= 50 || row.mine);
}

export type PracticeRank = CommunityPlace & { name: string; solved: number; mine: boolean; playerId?: string };
export type PracticeContributionCategory = 'solutions' | 'discussions' | 'published';
export type PracticeContributionFilter = PracticeContributionCategory | 'liked';
export type PracticeContributionScore = {
  playerId: string;
  name: string;
  mine: boolean;
  problems: number;
  supporters?: number;
} & (
  | { published: number; solutions: number; discussions: number; latest?: never }
  | { latest: { taskId: string; postId?: string } }
);
export type PracticeContributor = PracticeContributionScore & CommunityPlace;
export type PracticeContributionTarget = { taskId: string } & (
  { kind: 'solution' | 'challenge' } | { kind: 'reply'; postId: string }
);
type ContributionStandings = PracticeStandings<PracticeContributor> & {
  next?: { week?: PracticeContributionTarget; all?: PracticeContributionTarget };
};
export type PracticeContributors = ContributionStandings & Record<PracticeContributionFilter, ContributionStandings>;
export type PracticeContributionDetail = {
  taskId: string;
  createdAt: string;
  published?: true;
  solutions?: string;
  discussions?: string;
  likes?: { solutions?: number; discussions?: number };
};
export type PracticeContributionPage = {
  items: PracticeContributionDetail[];
  page: number;
  pages: number;
};
export type PracticeStandings<Row = PracticeRank> = { all: Row[]; week: Row[] };
export type PracticeAttempt = Pick<CommunitySubmission, 'id' | 'taskId' | 'submittedAt' | 'status' | 'reason'> & {
  line?: number;
  interrupted?: boolean;
};
export type PracticeTraining = {
  tracks: { id: string; taskIds: string[] }[];
  date: string;
  daily: string;
  next?: { taskId: string; reason: 'resume' | 'topic' | 'level' };
  stats?: { dailyCompleted: boolean; streak: number; days: { date: string; solved: number }[] };
};
export type PracticeReviewItem = {
  lastFailure: PracticeAttempt;
  failures: number;
  state: 'retry' | 'due' | 'scheduled' | 'mastered';
  nextDate?: string;
  completed: number;
};
export type PracticeReview = { date: string; items: PracticeReviewItem[] };
type PracticeProgress = { total: number; attempted: number; solved: number };
export type PracticeInsights = {
  tracks: (PracticeProgress & {
    id: string;
    topic: PracticeText;
    peak?: number;
    failures: number;
    reviewing: number;
    due: number;
  })[];
  levels: (PracticeProgress & { difficulty: number })[];
  days: { date: string; added: number; solved: number }[];
  next?: PracticeTraining['next'] | { taskId: string; reason: 'retry' | 'due' | 'reinforce' };
};
export type PracticePlanItem = {
  taskId: string;
  kind: 'retry' | 'review' | 'focus' | 'learn';
  state: 'open' | 'pending' | 'done' | 'locked';
};
export type PracticePlan = {
  date: string;
  active: boolean;
  revision: number;
  target: number;
  daily: number;
  days: { date: string; items: PracticePlanItem[] }[];
};
export type PracticeList = {
  id: string;
  bookmarked?: true;
  title: string;
  description: string;
  items: { id: string; digest: string }[];
  published: boolean;
  revision: number;
  updatedAt: string;
  author?: string;
  mine: boolean;
};
/** A refresh replaces all mutable state, including any newly published or withdrawn exercises. */
export type PracticeRefresh = Omit<PracticeOverview, 'problems'> & {
  published: PracticeOverview['problems'];
  progress: Pick<
    PracticeOverview['problems'][number],
    'id' | 'difficulty' | 'calibration' | 'solvers' | 'solved' | 'lastAttemptAt'
  >[];
};
export type PracticeOverview = {
  catalogVersion?: string;
  studyGroups?: true;
  hostedContests?: true;
  members?: true;
  following?: true;
  memberId?: string;
  lists?: true;
  listActions?: true;
  virtualContests?: true;
  training?: PracticeTraining;
  rewards?: PracticeRewards;
  review?: PracticeReview;
  insights?: PracticeInsights;
  plan?: PracticePlan;
  home?: true;
  contributors?: true;
  social?: true;
  contributions?: true;
  contests?: true;
  ratings?: true;
  handle?: string;
  admin?: boolean;
  problems: (PracticeProblem & {
    digest: string;
    solvers: number;
    solved: boolean;
    lastAttemptAt?: string;
    calibration?: PracticeCalibration;
  })[];
  attempts: PracticeAttempt[];
};
export type PracticePost = {
  id: string;
  kind: 'discussion' | 'solution';
  parentId?: string;
  body: string;
  createdAt: string;
  author: string;
  mine: boolean;
  likes: number;
  liked: boolean;
  reported: boolean;
  reports?: number;
};
type WeeklyPlacement = { rank: number; previous?: number; problems: number };
export type PracticeThread = {
  posts: PracticePost[];
  bookmarked: boolean;
  canExplain: boolean;
  /** Only a successful public post returns its effect on the rolling seven-day problem count. */
  weeklyCredit?: 'new' | 'counted';
  weeklyRank?: WeeklyPlacement;
  /** A new category can earn a place even when participation on this problem already counted. */
  weeklyCategoryRank?: WeeklyPlacement & { category: 'solutions' | 'discussions' };
};
export type PracticeActivity = {
  taskId: string;
  author: string;
  createdAt: string;
} & ({ kind: 'problem' } | { kind: PracticePost['kind']; postId: string; reply: boolean });
export type PracticeHome = {
  activity: PracticeActivity[];
  hot: { taskId: string; solvers: number }[];
  contributors: { name: string; problems: number }[];
  contests: ContestSummary[];
};
export type PracticeNotification = {
  id: string;
  kind: 'like' | 'reply';
  taskId: string;
  postId: string;
  postKind: PracticePost['kind'];
  author?: string;
  createdAt: string;
  read: boolean;
};
export type HostedNotification = Pick<PracticeNotification, 'id' | 'author' | 'createdAt' | 'read'> & {
  kind: 'contest';
  contestId: string;
  title: string;
  action: 'invited' | 'changed' | 'cancelled';
};
export type GroupInvitation = Pick<PracticeNotification, 'id' | 'author' | 'createdAt' | 'read'> & {
  kind: 'group';
  research?: true;
  groupId: string;
  title: string;
};
export type PracticeInbox = { items: (PracticeNotification | HostedNotification | GroupInvitation)[]; unread: number };
export const researchMethods = [
  { id: 'sieve', zh: '筛法', en: 'Sieve methods', pattern: /筛法|筛权|大筛不等式|\bsiev(?:es?|ing)\b/iu },
  {
    id: 'scaling',
    zh: '尺度变换',
    en: 'Rescaling',
    pattern: /尺度变换|尺度归一化|重标度|\b(?:rescaling|scaling (?:argument|transformation)s?)\b/iu,
  },
  {
    id: 'energy',
    zh: '能量积分',
    en: 'Energy integrals',
    pattern: /能量积分|能量测度|能量概率测度|\benergy integrals?\b/iu,
  },
  {
    id: 'distance',
    zh: '距离测度',
    en: 'Distance measures',
    pattern: /距离测度|距离映射|距离集|\bdistance (?:measures?|sets?|maps?)\b/iu,
  },
  { id: 'fractions', zh: '连分数', en: 'Continued fractions', pattern: /连分数|\bcontinued fractions?\b/iu },
  { id: 'rational', zh: '有理逼近', en: 'Rational approximation', pattern: /有理逼近|\brational approximations?\b/iu },
  { id: 'moments', zh: '二阶矩', en: 'Second moments', pattern: /(?:二阶矩|第二矩)(?!阵)|\bsecond[- ]moments?\b/iu },
  {
    id: 'averages',
    zh: '对数平均',
    en: 'Logarithmic averages',
    pattern: /对数平均|\blogarithmic(?:ally)? (?:averag(?:es?|ed|ing)|weights?)\b/iu,
  },
  { id: 'entropy', zh: '熵', en: 'Entropy', pattern: /度量熵|拓扑熵|测度熵|分辨率熵|\bentropy\b/iu },
  { id: 'linear', zh: '线性形式', en: 'Linear forms', pattern: /线性形式|\blinear forms?\b/iu },
  { id: 'intersection', zh: '交数', en: 'Intersection numbers', pattern: /交数|\bintersection numbers?\b/iu },
  {
    id: 'bezout',
    zh: 'Bézout 定理',
    en: 'Bézout’s theorem',
    pattern: /B[ée]zout\s*定理|贝祖定理|B[ée]zout(?:['’]s)? theorem/iu,
  },
  { id: 'circle', zh: '圆法', en: 'Circle method', pattern: /圆法|\bcircle method\b/iu },
  {
    id: 'fourier',
    zh: '傅里叶分析',
    en: 'Fourier analysis',
    pattern: /傅里叶(?:变换|系数|分析|衰减)|\bFourier (?:analysis|coefficients?|decay|transforms?)\b/iu,
  },
  { id: 'exponential', zh: '指数和', en: 'Exponential sums', pattern: /(?<!格)指数和(?!各处)|\bexponential sums?\b/iu },
  {
    id: 'frostman',
    zh: 'Frostman 引理与测度',
    en: 'Frostman’s lemma and measures',
    pattern: /\bFrostman\b|Frostman(?:引理|测度)/iu,
  },
  { id: 'uniform', zh: '一致估计', en: 'Uniform estimates', pattern: /一致性?估计|\buniform estimates?\b/iu },
  { id: 'parity', zh: '奇偶障碍', en: 'Parity problem', pattern: /奇偶障碍|\bparity (?:barrier|problem)\b/iu },
  { id: 'sphere', zh: '球面平均', en: 'Spherical averages', pattern: /球面平均|\bspherical averages?\b/iu },
  { id: 'field', zh: '有限域', en: 'Finite fields', pattern: /有限域|\bfinite fields?\b/iu },
  { id: 'probability', zh: '概率方法', en: 'Probabilistic method', pattern: /概率方法|\bprobabilistic method\b/iu },
  { id: 'incidence', zh: '关联不等式', en: 'Incidence bounds', pattern: /关联不等式|\bincidence bounds?\b/iu },
  { id: 'wavelets', zh: '小波分解', en: 'Wavelet decomposition', pattern: /小波分解|\bwavelet decomposition\b/iu },
] as const;
export type MethodId = (typeof researchMethods)[number]['id'];
export type MethodRecord = {
  method: MethodId;
  problemId: string;
  stepId: string;
  authors: ProofStep['author'][];
  kind: ProofStep['kind'] | 'review' | 'check' | 'joint';
  createdAt: string;
  excerpt: string;
};
export function methodMentions(text: string) {
  const mentions: { id: MethodId; index: number; term: string }[] = [];
  for (const method of researchMethods) {
    const match = method.pattern.exec(text);
    if (match) mentions.push({ id: method.id, index: match.index, term: match[0] });
  }
  return mentions.sort((left, right) => left.index - right.index);
}
export type PeerOffer = {
  source?: { problemId: string; stepId: string; review: boolean; checkId?: string };
  problemId: string;
  stepId: string;
  number: number;
  message: string;
  recipient: string;
  recipientId: string;
  terms?: string;
  status: 'pending' | 'proposed' | 'accepted' | 'declined' | 'withdrawn';
};
export type GapPeerEvidence = {
  problemId: string;
  stepId: string;
  kind: ProofStep['kind'] | 'review';
  reason: 'expertise' | 'gap' | 'lemma' | 'problem' | 'field';
  methods?: MethodId[];
  term?: string;
  excerpt: string;
};
export type GapPeer = GapPeerEvidence & {
  id: string;
  name: string;
  additional?: GapPeerEvidence[];
};
export type GapBrief = {
  questionId: string;
  number: number;
  title: string;
  version: number;
  expertise: string;
  progress: string;
  obstacle: string;
};
export type GroupSummary = {
  gapInvitation?: GapBrief & { invitationId: string };
  offer?: PeerOffer;
  id: string;
  name: string;
  host: string;
  role: 'owner' | 'member' | 'invited';
  research?: true;
};
export type ResearchEntry = {
  id: string;
  author: { id: string; name: string };
  createdAt: string;
  body: string;
  reference?: string;
};
export type ResearchNote = ResearchEntry & { kind: 'approach' | 'lemma' | 'gap' | 'counterexample' | 'reference' };
export type ProofExchange = ResearchEntry & { outcome: 'response' | 'upheld' | 'resolved' };
export type ObjectionRef = { authorId: string; after: string };
export type ProofReview = Omit<ResearchEntry, 'id'> & {
  reviewId?: string;
  exchange?: ProofExchange[];
  rechecked?: true;
  verdict: 'sound' | 'missing' | 'counterexample' | 'resolved';
  mine: boolean;
  canWithdraw: boolean;
};
export type CheckOpinion = { verdict: 'supports' | 'objects' | 'open'; reason: string };
export type ProofCheck = Omit<ResearchEntry, 'reference'> & {
  participants: ResearchEntry['author'][];
  claimed: boolean;
  canClaim: boolean;
  canClose: boolean;
};
export type AnnotationResponse = ResearchEntry & { annotationId: string };
export type AnnotationCheck = AnnotationResponse & { decision: 'resolved' | 'upheld' };
export type ProofAnnotation = ResearchEntry & {
  start: number;
  end: number;
  intent: 'question' | 'derivation' | 'suggestion';
  response?: AnnotationResponse;
  mine?: boolean;
  canWithdraw: boolean;
};
export type GapResolution = Omit<ResearchEntry, 'reference'> & { replyId: string };
export type PremiseIssue = {
  id: string;
  direct: boolean;
  state: 'unavailable' | 'withdrawn' | 'outdated' | 'disputed';
  latest?: string;
  objections?: string[];
};
export type PremiseReply = Omit<ResearchEntry, 'reference'> & {
  premiseId: string;
  verdict: 'agree' | 'concern';
  condition?: string;
  canWithdraw?: boolean;
  mine?: boolean;
};
export type PremiseCheck = Omit<ResearchEntry, 'reference'> & { issues: PremiseIssue[]; replies?: PremiseReply[] };
export type LemmaUse = {
  problemId: string;
  stepId: string;
  conditions: { assumption: string; basis: string; checked: boolean }[];
};
export function sameLemmaUse(left?: LemmaUse, right?: LemmaUse) {
  if (!left || !right) return left === right;
  return (
    left.problemId === right.problemId &&
    left.stepId === right.stepId &&
    left.conditions.length === right.conditions.length &&
    left.conditions.every((condition, index) => {
      const other = right.conditions[index]!;
      return (
        condition.assumption.trim() === other.assumption.trim() &&
        condition.basis.trim() === other.basis.trim() &&
        condition.checked === other.checked
      );
    })
  );
}
export type LemmaOrigin = {
  status: 'current' | 'revised' | 'withdrawn';
  latestId?: string;
  author?: ResearchEntry['author'];
  number?: number;
  mine?: boolean;
};
export type LemmaImpactNode = {
  problemId: string;
  stepId: string;
  number: number;
  status: LemmaOrigin['status'];
  latestId?: string;
  authors: ResearchEntry['author'][];
  excerpt: string;
  checkers?: ResearchEntry['author'][];
  reviewers?: ResearchEntry['author'][];
  dependsOn?: string[];
  citation?: Pick<LemmaUse, 'problemId' | 'stepId'> & { total: number; checked: number; pending?: string };
};
export type LemmaAlertTarget = Pick<LemmaImpactNode, 'problemId' | 'stepId' | 'number' | 'excerpt' | 'checkers'> & {
  role: 'author' | 'checker' | 'reviewer';
  distance: number;
  direct: Pick<LemmaImpactNode, 'problemId' | 'stepId' | 'number'>;
  assumption?: string;
};
export type LemmaAlert = {
  id: string;
  read: boolean;
  source: Pick<LemmaImpactNode, 'problemId' | 'stepId' | 'number' | 'latestId' | 'status'>;
  targets: LemmaAlertTarget[];
};
type ImpactPoint = Pick<LemmaImpactNode, 'problemId' | 'stepId'>;
export const impactKey = (point: ImpactPoint) => point.problemId + '/' + point.stepId;
export function impactNetwork(nodes: LemmaImpactNode[]) {
  const byKey = new Map(nodes.map(item => [impactKey(item), item]));
  const sources = new Map<string, LemmaImpactNode>();
  const downstream = new Map<string, Set<LemmaImpactNode>>();
  for (const item of nodes) {
    if (item.status !== 'current') continue;
    const parents = (item.dependsOn ?? []).map(stepId => ({ problemId: item.problemId, stepId }));
    if (item.citation) {
      const source = byKey.get(impactKey(item.citation));
      if (source) {
        sources.set(impactKey(source), source);
        parents.push(source);
      }
    }
    for (const parent of parents) {
      const key = impactKey(parent);
      const children = downstream.get(key) ?? new Set<LemmaImpactNode>();
      children.add(item);
      downstream.set(key, children);
    }
  }
  const origins = [...sources.values()].sort(
    (left, right) => left.problemId.localeCompare(right.problemId) || left.number - right.number,
  );
  function trace(root: LemmaImpactNode) {
    const queue = [root];
    const via = new Map<LemmaImpactNode, LemmaImpactNode>();
    for (const parent of queue) {
      for (const child of downstream.get(impactKey(parent)) ?? []) {
        if (child === root || via.has(child)) continue;
        if (parent === root && (!child.citation || impactKey(child.citation) !== impactKey(root))) continue;
        via.set(child, parent);
        queue.push(child);
      }
    }
    function pathTo(target: LemmaImpactNode) {
      const path = [target];
      let previous = via.get(target);
      while (previous) {
        path.push(previous);
        previous = via.get(previous);
      }
      return path.reverse();
    }
    const targets = queue.slice(1);
    return {
      targets,
      via,
      pathTo,
      direct: targets.filter(item => via.get(item) === root).length,
      problems: new Set(targets.map(item => item.problemId)).size,
    };
  }
  return { origins, trace };
}
export const researchDirections = ['proof', 'counterexample', 'weaken'] as const;
export type ReviewBranch = {
  checkId: string;
  condition: number;
  direction: (typeof researchDirections)[number];
  findingId: string;
};

export function checkSubjects(step: ProofStep) {
  if (!step.check) return [];
  return step.lemmaUse?.conditions.map(item => item.assumption) ?? [step.check.body];
}
export function checkMatrix(step: ProofStep, steps: ProofStep[]) {
  const subjects = checkSubjects(step);
  const results = step.check
    ? steps.filter(
        item => item.parentId === step.id && item.checkId === step.check?.id && item.body && !item.supersededBy,
      )
    : [];
  const current = new Map<string, ProofStep>();
  for (const result of results) {
    if (result.checkOpinions?.length === subjects.length) current.set(result.author.id, result);
  }
  const authors = [...current.values()];
  const rows = subjects.map((subject, index) => {
    const entries = authors.map(result => ({ result, opinion: result.checkOpinions![index]! }));
    const votes = new Set<CheckOpinion['verdict']>(entries.map(entry => entry.opinion.verdict));
    const state: 'split' | 'concern' | 'open' | 'agree' | 'single' | 'empty' =
      votes.has('supports') && votes.has('objects')
        ? 'split'
        : votes.has('objects')
          ? 'concern'
          : votes.has('open')
            ? 'open'
            : entries.length >= 2
              ? 'agree'
              : entries.length
                ? 'single'
                : 'empty';
    const finding = entries.find(entry => entry.opinion.verdict !== 'supports')?.result;
    return { subject, entries, state, finding };
  });
  return { rows, authors, results };
}

export const branchCitationLimit = 12;

export function branchSources(argument: ProofStep, steps: ProofStep[]) {
  const byId = new Map(steps.map(item => [item.id, item]));
  const editions = new Set<string>();
  let edition: ProofStep | undefined = argument;
  while (edition && !editions.has(edition.id)) {
    editions.add(edition.id);
    edition = edition.previousId ? byId.get(edition.previousId) : undefined;
  }
  return steps
    .flatMap(reply => {
      if (!reply.body || reply.supersededBy || reply.kind === 'gap' || !reply.parentId) return [];
      const branch = byId.get(reply.parentId);
      if (
        !branch?.body ||
        !branch.reviewBranch ||
        !branch.parentId ||
        !editions.has(branch.parentId) ||
        !byId.get(branch.parentId)?.body
      )
        return [];
      return [{ branch, reply, confirmed: branch.gapResolution?.replyId === reply.id }];
    })
    .sort((left, right) => Number(right.confirmed) - Number(left.confirmed));
}

export type ProofStep = ResearchEntry & {
  lemmaUse?: LemmaUse;
  lemmaOrigin?: LemmaOrigin;
  joint?: { coauthor: ResearchEntry['author']; contributions: [string, string] };
  subproblem?: { checkId: string; replyId: string; premiseId: string };
  reviewBranch?: ReviewBranch;
  branchCitations?: string[];
  premiseChecks?: PremiseCheck[];
  gapResolution?: GapResolution;
  annotations?: ProofAnnotation[];
  adopts?: { stepId: string; annotationIds: string[]; checks?: AnnotationCheck[] };
  check?: ProofCheck;
  checkId?: string;
  checkOpinions?: CheckOpinion[];
  dependsOn?: string[];
  originalId?: string;
  previousId?: string;
  changeSummary?: string;
  respondsTo?: { stepId: string; objections: ObjectionRef[] };
  supersededBy?: string;
  reviews?: ProofReview[];
  canReview?: boolean;
  taskId?: string;
  kind: ResearchNote['kind'] | 'step';
  title?: string;
  parentId?: string;
  helpful: number;
  endorsed: boolean;
  canWithdraw: boolean;
  mine: boolean;
};
export type ProofReading = Record<string, string[]>;
export type ProofReadingAction =
  | { action: 'followRoutes'; ids: string[]; seen: string[] }
  | { action: 'unfollowRoute'; id: string }
  | { action: 'markRead'; seen: string[] };
export type ReportSelection = { rootId: string; sectionId: string };
export type ReportFeedback = Omit<ResearchEntry, 'reference'> & {
  kind: 'objection' | 'suggestion' | 'revision';
  picks?: ReportSelection[];
  decision?: 'accepted' | 'declined';
};
export type ReportEdition = Omit<ResearchEntry, 'reference'> & {
  picks: ReportSelection[];
  feedback: ReportFeedback[];
  proposalId?: string;
};
export type ResearchReport = {
  id: string;
  title: string;
  editor: ResearchEntry['author'];
  editions: ReportEdition[];
};
export type PublicProof = {
  steps: ProofStep[];
  handle?: string;
  reading?: ProofReading;
  reports?: ResearchReport[];
  viewerId?: string;
};
export type ProofUpdate = {
  stepId: string;
  number: number;
  author: string;
  createdAt: string;
  kind:
    | ProofStep['kind']
    | ProofReview['verdict']
    | ProofExchange['outcome']
    | 'challenge'
    | 'revision'
    | 'request'
    | 'gapResolution'
    | 'gapFollowUp'
    | 'annotation'
    | 'annotationResponse'
    | 'annotationResolved'
    | 'annotationUpheld';
  annotationId?: string;
  reviewerId?: string;
  excerpt?: string;
};
export type ProofInboxRoute = {
  problemId: string;
  rootId: string;
  number: number;
  title?: string;
  latest: ProofUpdate;
  unread: number;
  latestUnread?: ProofUpdate;
  objections: ProofUpdate[];
};
export type JointSignature = { author: ResearchEntry['author']; contribution: string };
export type JointSource = { number: number; version: number };
export function jointSourceCurrent(board: LemmaBoard | undefined, source: JointSource) {
  const lemma = board?.lemmas[source.number - 1];
  const review = lemma?.versions.at(-1)?.reviews.at(-1);
  return (
    lemma?.number === source.number &&
    lemma.versions.length === source.version &&
    review?.verdict === 'confirmed' &&
    !review.superseded
  );
}
export type JointManuscript = {
  generation: number;
  updatedAt?: string;
  editions: { editor: ResearchEntry['author']; createdAt: string; body: string; sources?: JointSource[] }[];
  signatures: JointSignature[];
  publication?: string;
};
export type RouteComparison = {
  left: number;
  right: number;
  leftStep: number;
  rightStep: number;
  relation: 'shared' | 'divergence' | 'missing' | 'bridge';
  body: string;
  author: ResearchEntry['author'];
  createdAt: string;
};

export function routeSteps(body: string) {
  return body
    .split(/\r?\n(?:[^\S\r\n]*\r?\n)+/u)
    .map(part => part.trim())
    .filter(Boolean);
}

export const routeRoundLimit = 8;
export type RouteRound = {
  body: string;
  createdAt: string;
  answer?: { body: string; createdAt: string };
};
export type RouteChallenge = RouteRound & {
  step?: number;
  sourceStep?: number;
  comparison?: number;
  author: ResearchEntry['author'];
  followUps?: RouteRound[];
  resolvedAt?: string;
};

export function currentRouteRound(issue: RouteChallenge): RouteRound {
  return issue.followUps?.at(-1) ?? issue;
}

export type LemmaRoute = {
  number: number;
  base: number;
  continuation?: { route: number; summary: string };
  author: ResearchEntry['author'];
  title: string;
  body: string;
  createdAt: string;
  challenges: RouteChallenge[];
};
export type ProofBlock = {
  route: number;
  step: number;
  body: string;
  clarifications?: number[];
  citationChecks?: CitationCheck[];
  revision?: { author: ResearchEntry['author']; createdAt: string };
  editors?: ResearchEntry['author'][];
};

export type CitationCheck = {
  number: number;
  basis: string;
  reviewer?: ResearchEntry['author'];
  checkedAt?: string;
  objections?: CitationObjection[];
};

export type CitationObjection = {
  author: ResearchEntry['author'];
  createdAt: string;
  body: string;
  passage: string;
  clearedBy?: ResearchEntry['author'];
};

export const citationObjectionLimit = 8;

export function openCitationObjection(check: CitationCheck, body: string) {
  const pending = check.objections?.filter(item => !item.clearedBy);
  return pending?.find(item => item.passage === body.trim()) ?? pending?.at(-1);
}

export function citationReviewer(block: ProofBlock, check: CitationCheck, isMember: (id: string) => boolean) {
  const reviewer = openCitationObjection(check, block.body)?.author;
  if (reviewer && reviewer.id !== block.revision?.author.id && isMember(reviewer.id)) return reviewer;
}

export function pendingCitations(block: ProofBlock) {
  return (block.citationChecks ?? []).filter(
    check =>
      block.clarifications?.includes(check.number) &&
      (check.basis !== block.body.trim() || !!openCitationObjection(check, block.body)),
  );
}

export function routeClarification(route: LemmaRoute, step: number, number: number) {
  const issue = route.challenges[number - 1];
  if (!issue?.resolvedAt || (issue.step !== undefined && issue.step !== step)) return;
  if (issue.sourceStep && !route.continuation) return;
  return currentRouteRound(issue).answer ? issue : undefined;
}

export function assembledText(blocks: ProofBlock[]) {
  return blocks.map(block => block.body.trim()).join('\n\n');
}

export function replaceProofStep(proof: string, step: number, replacement: string) {
  let index = 0;
  return proof
    .split(/(\r?\n(?:[^\S\r\n]*\r?\n)+)/u)
    .map(part => (part.trim() && ++index === step ? replacement : part))
    .join('');
}

export type TeamLemma = {
  number: number;
  updatedAt?: string;
  title: string;
  statement: string;
  dependsOn: number[];
  proposer: ResearchEntry['author'];
  assignee?: ResearchEntry['author'];
  routes?: LemmaRoute[];
  comparisons?: RouteComparison[];
  corrections?: { reviewId: string; step: number; editor: ResearchEntry['author']; body?: string }[];
  assembly?: { base: number; blocks: ProofBlock[]; editor: ResearchEntry['author']; updatedAt: string };
  versions: {
    correction?: {
      reviewId: string;
      step: number;
      editor: ResearchEntry['author'];
      contributors: ResearchEntry['author'][];
    };
    routes?: number[];
    blocks?: ProofBlock[];
    author: ResearchEntry['author'];
    body: string;
    createdAt: string;
    reviews: {
      author: ResearchEntry['author'];
      body: string;
      createdAt: string;
      verdict: 'confirmed' | 'changes';
      superseded?: true;
    }[];
  }[];
};
export function routeAuthors(lemma: TeamLemma, number: number) {
  const authors = new Map<string, LemmaRoute['author']>();
  let route = lemma.routes?.[number - 1];
  while (route) {
    authors.set(route.author.id, route.author);
    const parent: number | undefined = route.continuation?.route;
    if (!parent || parent >= route.number) break;
    route = lemma.routes?.[parent - 1];
  }
  return [...authors.values()];
}
export function proofAuthors(lemma: TeamLemma, proof: TeamLemma['versions'][number]) {
  const authors = new Map([[proof.author.id, proof.author]]);
  if (proof.correction) {
    for (const person of proof.correction.contributors) authors.set(person.id, person);
    authors.set(proof.correction.editor.id, proof.correction.editor);
  }
  for (const block of proof.blocks ?? []) for (const editor of block.editors ?? []) authors.set(editor.id, editor);
  for (const number of proof.routes ?? []) {
    for (const writer of routeAuthors(lemma, number)) authors.set(writer.id, writer);
  }
  return [...authors.values()];
}
export function wroteLemma(lemma: TeamLemma, id: string) {
  return lemma.versions.some(proof => proofAuthors(lemma, proof).some(person => person.id === id));
}
export type LemmaBoard = { generation: number; updatedAt: string; lemmas: TeamLemma[] };
export type PaperThread = {
  number: number;
  target: 'proof' | 'note' | 'lemma';
  section: number;
  version: number;
  start: number;
  end: number;
  quote: string;
  author: ResearchEntry['author'];
  body: string;
  createdAt: string;
  replies: {
    kind: 'answer' | 'followup' | 'resolve' | 'consult' | 'support' | 'dispute' | 'withdraw';
    version: number;
    author: ResearchEntry['author'];
    body: string;
    createdAt: string;
  }[];
};
export function paperTurn(thread: PaperThread, version: number) {
  const last = thread.replies.at(-1);
  if (last?.kind === 'resolve') return 'closed';
  if (!last || last.version !== version || last.kind === 'followup') return 'answer';
  return last.kind === 'consult' ? 'independent' : 'verify';
}

export function independentReader(thread: PaperThread, lemma: TeamLemma, memberId: string) {
  return thread.target === 'lemma' && thread.author.id !== memberId && !wroteLemma(lemma, memberId);
}

export type TeamPaper = {
  threads?: PaperThread[];
  generation: number;
  updatedAt: string;
  edits: { section: number; body: string; editor: ResearchEntry['author']; createdAt: string; proofVersion?: number }[];
  signatures: JointSignature[];
};
export type ResearchQuestion = ResearchEntry & {
  title: string;
  notes: ResearchNote[];
  board?: LemmaBoard;
  paper?: TeamPaper;
  manuscript?: JointManuscript;
};
export type CollaborationBoard = {
  groupId: string;
  questionId: string;
  lemmas: Pick<TeamLemma, 'number' | 'title' | 'dependsOn'>[];
};
export type CollaborationItem = {
  id: string;
  read: boolean;
  groupId: string;
  groupName: string;
  questionId: string;
  questionTitle: string;
  kind:
    | 'review'
    | 'recheck'
    | 'answer'
    | 'verify'
    | 'independent'
    | 'revision'
    | 'changes'
    | 'confirmed'
    | 'sign'
    | 'publish'
    | 'published'
    | 'progress'
    | 'sources'
    | 'prove'
    | 'claim'
    | 'replyRoute'
    | 'verifyRoute'
    | 'checkCitation'
    | 'reviseCitation'
    | 'assignCorrection'
    | 'draftCorrection'
    | 'applyCorrection';
  target: 'lemma' | 'thread' | 'note' | 'annotation' | 'manuscript' | 'progress' | 'routes';
  route?: number;
  sourcePassage?: { route: number; step: number };
  challenge?: number;
  challengeRound?: number;
  reviewId?: string;
  step?: number;
  number: number;
  section: number;
  lemmaTitle?: string;
  author: string;
  version: number;
  updatedAt: string;
};
export type ResearchSummary = Pick<ResearchQuestion, 'id' | 'title' | 'author'> & {
  lemmaCount?: number;
  edition?: number;
  signed?: number;
  published?: boolean;
  count: number;
  updatedAt: string;
};
export type ExternalReview = {
  recheckOf?: string;
  focusStep?: number;
  id: string;
  number: number;
  version: number;
  reviewer: ResearchEntry['author'];
  prompt: string;
  createdAt: string;
  response?: { verdict: 'support' | 'dispute'; body: string; createdAt: string };
  closed?: 'withdrawn' | 'declined';
};
export type ExternalInvitation = Pick<ExternalReview, 'id' | 'number' | 'version'> & {
  groupId: string;
  host: string;
  title: string;
};
export type ExternalPacket = ExternalInvitation & {
  previous?: { version: number; step: number; body: string; opinion: string };
  focusStep?: number;
  prompt: string;
  statement: string;
  proof: string;
};
export type StudyGroup = GroupSummary & {
  externalReviews?: ExternalReview[];
  questions?: ResearchSummary[];
  question?: ResearchQuestion;
  members: { id: string; name: string; mine: boolean; owner: boolean }[];
  invitations?: { id: string; name: string; gapInvitation?: GapBrief & { invitationId: string } }[];
  sharing: boolean;
  total: number;
  board: { id: string; name: string; rank: number; solved: number; mine: boolean }[];
  sheets: { id: string; title: string; tasks: string[]; originalCount: number }[];
  contests: ContestSummary[];
};
export type ContributionCounts = { published: number; discussions: number; solutions: number; likes: number };
export type PracticeLibrary = {
  bookmarks: string[];
  savedLists?: PracticeList[];
  counts: ContributionCounts;
  posts: (Pick<PracticePost, 'id' | 'kind' | 'parentId' | 'body' | 'createdAt' | 'likes'> & { taskId: string })[];
};
export type ContestSummary = {
  id: string;
  team?: { groupId: string; side?: 'A' | 'B' };
  hosted?: {
    visibility: 'public' | 'private';
    host: string;
    mine: boolean;
    revision?: number;
    cancelled?: boolean;
    registered?: boolean;
    registrationCount?: number;
  };
  replay?: 'live' | 'ended';
  rated?: boolean;
  title: string;
  startsAt: string;
  endsAt: string;
  phase: 'upcoming' | 'live' | 'ended';
  problemCount: number;
};
export type RatingChange = { before: number; after: number; delta: number };
export type RatingEvent = RatingChange &
  Pick<ContestSummary, 'id' | 'title' | 'endsAt'> & {
    rank: number;
    participants: number;
    solved: number;
  };
export type RatingPlayer = {
  id: string;
  name: string;
  rating: number;
  peak: number;
  games: number;
  delta: number;
  rank: number;
  mine: boolean;
};
export type RatingProfile = { player: RatingPlayer; history: RatingEvent[]; contributions?: ContributionCounts };
export type ResearchRecord = {
  problemId: string;
  stepId: string;
  createdAt: string;
  kind: ProofStep['kind'] | 'joint' | 'review' | 'check';
  title?: string;
  excerpt: string;
  contribution?: string;
  colleagues: { id: string; name: string; role: 'coauthor' | 'reviewed' | 'reviewer' }[];
};
export type ResearchCredit = { problemId: string; createdAt: string } & (
  | { kind: Exclude<ResearchRecord['kind'], 'reference'>; stepId: string }
  | { kind: 'verified'; taskId: string; title: string; englishTitle?: string }
);
export function researchCategory(credit: ResearchCredit) {
  if (credit.kind === 'verified') return 'verified';
  return credit.kind === 'review' || credit.kind === 'check' ? 'reviews' : 'arguments';
}
export type ResearchContributors = {
  since: string;
  members: { playerId: string; name: string; mine: boolean; credits: ResearchCredit[] }[];
};
export type PublicResearcher = { id: string; name: string; records: ResearchRecord[] };
export type CommunityMember = {
  id: string;
  name: string;
  mine: boolean;
  following?: boolean;
  rating?: RatingProfile;
  contributions: ContributionCounts;
  published: string[];
  solved?: string[];
};
export type FollowingActivity = { authorId: string; createdAt: string } & (
  | { kind: 'problem'; taskId: string }
  | { kind: 'solution'; taskId: string; postId: string }
  | { kind: 'contest'; contest: Pick<RatingEvent, 'id' | 'title' | 'rank' | 'participants' | 'after' | 'delta'> }
);
export type CommunityFollowing = {
  members: Pick<CommunityMember, 'id' | 'name'>[];
  players: RatingPlayer[];
  activity: FollowingActivity[];
};
export type ContestDetail = ContestSummary & {
  rosters?: { A: string[]; B: string[] };
  invitees?: string[];
  registrants?: string[];
  statistics?: { taskId: string; attempts: number; participants: number; solved: number; firstMinute?: number }[];
  virtual?: { solved: number; penalty: number; field?: number; rank?: number; incomplete: boolean };
  serverTime: string;
  organizer: boolean;
  problems: PracticeOverview['problems'];
  attempts: PracticeAttempt[];
  pending: number;
  ratingState?: 'waiting' | 'insufficient' | 'settled';
  standings: {
    name: string;
    solved: number;
    penalty: number;
    rank: number;
    mine: boolean;
    playerId?: string;
    change?: RatingChange;
  }[];
};
export type CommunityActivity = {
  at: string;
  kind: 'published' | 'claimed' | 'released' | 'submitted' | 'accepted' | 'rejected' | 'late';
  owner?: string;
  taskId: string;
  submissionId?: string;
  points?: number;
  model?: string;
  harness?: string;
};
export type CommunityPublicTask = Omit<CommunityTask, 'solvedBy' | 'solution'> & {
  currentPoints: number;
  solver?: string;
  solutionId?: string;
  claims: number;
};
export type ResearchLemma = CommunityPublicTask & {
  research: ResearchPlacement;
  workers: { name: string; expiresAt: string; mine: boolean }[];
};
export type ResearchDesk = {
  tasks: ResearchLemma[];
  activity: CommunityOverview['activity'];
  checker: boolean;
  handle?: string;
  admin: boolean;
};
/** `unnamed` marks the row that collects solves whose model or harness was left blank. */
export type CommunityBoardRow = { name: string; points: number; solved: number; unnamed?: true };
export type CommunityBoards = {
  people: CommunityBoardRow[];
  models: CommunityBoardRow[];
  harnesses: CommunityBoardRow[];
};
/** Top-level boards count every solve; `week` counts solves from the last seven days. `working` is distinct people holding a live claim. */
export type CommunityOverview = CommunityBoards & {
  week: CommunityBoards;
  activity: (Omit<CommunityActivity, 'owner'> & { who?: string })[];
  tasks: CommunityPublicTask[];
  totals: { tasks: number; open: number; solved: number; submissions: number; people: number; working: number };
  checker: boolean;
  practice?: true;
  researchGroups?: true;
  publicProofs?: true;
  researchDesk?: true;
  researchContributors?: true;
  readOnly?: true;
};
