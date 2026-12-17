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
export type PracticeCalibration = {
  baseline: number;
  sample?: { participants: number; firstPasses: number };
};
type PracticeText = { zh: string; en: string };
export type PracticeProblem = {
  id: string;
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
export type PracticeRank = { rank: number; name: string; solved: number; mine: boolean; playerId?: string };
export type PracticeStandings = { all: PracticeRank[]; week: PracticeRank[] };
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
export type PracticeOverview = {
  studyGroups?: true;
  hostedContests?: true;
  members?: true;
  following?: true;
  memberId?: string;
  lists?: true;
  listActions?: true;
  virtualContests?: true;
  training?: PracticeTraining;
  review?: PracticeReview;
  insights?: PracticeInsights;
  plan?: PracticePlan;
  home?: true;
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
export type PracticeThread = { posts: PracticePost[]; bookmarked: boolean; canExplain: boolean };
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
export type GroupSummary = {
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
export type ProofStep = ResearchEntry & {
  gapResolution?: GapResolution;
  annotations?: ProofAnnotation[];
  adopts?: { stepId: string; annotationIds: string[]; checks?: AnnotationCheck[] };
  check?: ProofCheck;
  checkId?: string;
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
export type ResearchQuestion = ResearchEntry & { title: string; notes: ResearchNote[] };
export type ResearchSummary = Pick<ResearchQuestion, 'id' | 'title' | 'author'> & { count: number; updatedAt: string };
export type StudyGroup = GroupSummary & {
  questions?: ResearchSummary[];
  question?: ResearchQuestion;
  members: { id: string; name: string; mine: boolean; owner: boolean }[];
  invitations?: { id: string; name: string }[];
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
  readOnly?: true;
};
