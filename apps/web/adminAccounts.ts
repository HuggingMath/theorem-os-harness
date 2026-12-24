import { mathDigest } from '../../src/math/mathRuntimeIo';
import { reportedTotalTokens } from '../../src/solver/usageBudget';
import type { WebAccount, WebAuth } from './auth';
import { adminChatSummaries } from './conversations';
import type { WebExplainer } from './explain';
import type { WebExplanations } from './explanations';
import { formalizationPhaseText, formalizationReasonText } from './formalizationReasons';
import type { WebFormalization } from './formalizationTypes';
import { acceptedTitle, isAcceptedRun, isRejectedRun, runProgress, stopCause, stoppedLabel } from './presentation';
import type { WebExplanation, WebExplanationPhase, WebFailureKind, WebRun } from './shared';
import type { WebFormalizations } from './formalizations';
import type { WebJobs } from './jobs';
import { accountLogin, type WebExplainUsage } from './shared';
import type { WebStorage } from './storage';

function counter() {
  return { count: 0, reported: 0, tokens: 0 };
}
type Counter = ReturnType<typeof counter>;
function add(group: Counter, tokens: number | null | undefined) {
  group.count++;
  if (tokens != null && Number.isSafeInteger(tokens) && tokens >= 0) {
    group.tokens += tokens;
    group.reported++;
  }
}

function record(value: unknown) {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : undefined;
}
type Activity = {
  kind: 'research' | 'formalization' | 'review' | 'explanation' | 'chat';
  at?: string;
  finished?: string;
  title?: string;
  step?: string;
  updated?: string;
  position?: number;
  round?: number;
  actions?: number;
  stages?: { label: string; at: string }[];
  status: string;
  model?: string;
  tokens: number | null;
  input?: number;
  output?: number;
};

// Use only a bounded title, never source, log messages, provider errors or conversation turns.
function subject(value?: string) {
  if (!value) return;
  const title = value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\s]+/gu, ' ').trim();
  if (
    !title ||
    /(?:\b(?:api[_ -]?key|authorization|bearer|password|secret|token|cookie)\b|密码|密钥|sk-[a-z0-9_-]{8,}|:\s*=\s*by\b|^import\s|\x60\x60\x60)/iu.test(
      title,
    )
  )
    return;
  return title.length > 160 ? title.slice(0, 159) + '…' : title;
}
const failureLabels: Record<WebFailureKind, string> = {
  authentication: '模型认证失败',
  rate_limit: '模型请求受限',
  network: '网络异常',
  budget: '用量到达上限',
  time_limit: '解题时间用完',
  environment: '证明环境异常',
  source: '源码检查失败',
  protocol: '响应格式异常',
  interrupted: '运行中断',
  unknown: '运行错误',
};
function researchStep(run: WebRun) {
  if (run.status === 'queued') return '等待证明资源';
  if (run.status === 'running') {
    const phase = runProgress({ ...run, events: run.events ?? [] }).phaseLabel;
    return phase === '等你批准计划' ? '等待用户批准计划' : phase;
  }
  if (run.status === 'cancelled') return '已取消证明';
  if (isAcceptedRun(run)) return acceptedTitle(run);
  if (isRejectedRun(run)) return '证明验收未通过';
  if (run.failure?.kind) return failureLabels[run.failure.kind];
  if (run.result?.status === 'runtime_error' || run.status === 'error') return '运行错误';
  if (run.result?.report && stopCause(run)) return stoppedLabel(run);
  return '未取得通过验收的证明';
}
const explanationSteps: Record<WebExplanationPhase, string> = {
  queued: '等待生成讲解',
  waiting_review: '等待陈述复核',
  preparing: '准备讲解',
  extracting: '提取证明步骤',
  planning: '梳理证明思路',
  reading: '复核正文推理',
  writing: '撰写讲解',
  auditing: '审核讲解',
  revising: '修订讲解',
  retrying: '重试生成',
  finishing: '整理讲解',
};
function explanationStep(item: WebExplanation) {
  if (item.status === 'approved') return '讲解已通过审核';
  const progress = item.progress;
  const parts = [item.language === 'zh' ? '中文讲解' : item.language === 'en' ? '英文讲解' : '证明讲解'];
  if (progress) {
    parts.push(explanationSteps[progress.phase]);
    if (progress.batches) parts.push('已通过 ' + (progress.approvedBatches ?? 0) + '/' + progress.batches + ' 批');
  }
  return parts.join(' · ');
}
function formalizationStep(task: WebFormalization) {
  if (task.status === 'confirmed') return task.confirmation === 'manual' ? '用户已确认陈述' : '陈述已确认';
  if (task.status === 'review') return '等待用户确认陈述';
  const phase = formalizationPhaseText(task.progress?.phase);
  return task.reason && ['error', 'exhausted'].includes(task.status)
    ? phase + ' · ' + formalizationReasonText(task.reason)
    : phase;
}

function breakdown(usage: unknown, total: number | null) {
  const data = record(usage);
  const input = data?.inputTokens,
    output = data?.outputTokens;
  if (
    typeof input !== 'number' ||
    typeof output !== 'number' ||
    input < 0 ||
    output < 0 ||
    !Number.isSafeInteger(input) ||
    !Number.isSafeInteger(output) ||
    input + output !== total
  )
    return {};
  return { input, output };
}

function runTokens(snapshot: unknown) {
  const data = record(snapshot);
  const total = record(data?.tokenBudget)?.reportedTotalTokens;
  return reportedTotalTokens(record(data?.usage)) ?? reportedTotalTokens({ totalTokens: total });
}

function sessionTokens(evidence: unknown) {
  const sessions = record(evidence)?.sessions;
  if (!Array.isArray(sessions)) return null;
  const counted = sessions.map(session => reportedTotalTokens(record(session?.usage))).filter(n => n !== null);
  return counted.length ? counted.reduce((sum, n) => sum + n, 0) : null;
}

// Progress and final evidence describe overlapping work. Progress can also include discarded attempts.
function latestTotal(progress: number | undefined, evidence: number | null) {
  if (progress == null || !Number.isSafeInteger(progress) || progress < 0) return evidence;
  return Math.max(progress, evidence ?? 0);
}

const chatPath = (owner: string) => ['owners', mathDigest(owner), 'chat-usage.json'];
type ChatUsage = Counter & { lastAt?: string; recent?: Activity[] };
const recentAnswerLimit = 100;

/** Keep lifetime counts and a bounded history of completed answers without prompt or reply text. */
export function recordChatUsage(
  storage: WebStorage,
  auth: WebAuth,
  owner: string,
  usage?: WebExplainUsage,
  model?: string,
  activity?: { at: string; topic?: string },
) {
  // A reply may complete after the owner has closed the account.
  if (!auth.listAccounts().some(account => owner === 'account:' + account.id)) return;
  const path = chatPath(owner);
  const chat: ChatUsage = storage.getRecord<ChatUsage>(path) ?? counter();
  const at = new Date().toISOString();
  const tokens = reportedTotalTokens(usage);
  add(chat, tokens);
  const answer: Activity = {
    kind: 'chat',
    at: activity?.at ?? at,
    finished: at,
    title: subject(activity?.topic),
    status: 'completed',
    tokens,
    ...breakdown(usage, tokens),
  };
  if (model) answer.model = model;
  const recent = [answer, ...(chat.recent ?? [])].slice(0, recentAnswerLimit);
  storage.saveRecord(path, { ...chat, lastAt: at, recent });
}

type Aliases = ReadonlyMap<string, { email: string; accountId: string }>;

export function createAccountReport(
  storage: WebStorage,
  jobs: WebJobs,
  formalizations: WebFormalizations,
  explainer?: Pick<WebExplainer, 'current'>,
  explanations?: Pick<WebExplanations, 'get'>,
) {
  // Cache only totals from immutable evidence, never task bodies. A retry gets a fresh explanation ID.
  let evidenceTotals = new Map<string, number | null>();
  return (auth: WebAuth, hasWestlake: (account: WebAccount) => boolean, aliases?: Aliases) => {
    const next = new Map<string, number | null>();
    function evidence(key: string, read: () => unknown) {
      if (!evidenceTotals.has(key)) {
        const value = read();
        if (!value) return null;
        evidenceTotals.set(key, sessionTokens(value));
      }
      const total = evidenceTotals.get(key)!;
      next.set(key, total);
      return total;
    }
    const accounts = auth.listAccounts().map(account => {
      const login = accountLogin(account);
      const workbench = auth.allowed(login);
      const community = auth.allowed(login, 'huggingmath');
      const needsTerms = workbench && auth.needsTerms(login);
      const westlake = workbench && hasWestlake(account);
      const owner = 'account:' + account.id;
      const alias = Array.from(aliases ?? []).find(
        ([, identity]) => identity.accountId === account.id && identity.email === account.email,
      )?.[0];
      const research = counter(),
        formalization = counter(),
        review = counter(),
        explanation = counter();
      const chat = storage.getRecord<ChatUsage>(chatPath(owner));
      const activities: Activity[] = (chat?.recent ?? []).map(
        ({ at, finished, title, model, tokens, input, output }) => ({
          title: subject(title),
          finished,
          updated: finished ?? at,
          step: '已回答',
          kind: 'chat',
          status: 'completed',
          at,
          model,
          tokens,
          input,
          output,
        }),
      );
      let lastActivity = chat?.lastAt ?? '';
      const touch = (date?: string) => {
        if (date && date > lastActivity) lastActivity = date;
      };
      const answering = explainer?.current(owner);
      if (answering) {
        activities.push({
          kind: 'chat',
          status: 'running',
          title: subject(answering.topic),
          at: answering.at,
          updated: answering.at,
          model: answering.model,
          step: '正在回答提问',
          tokens: null,
        });
        touch(answering.at);
      }
      for (const run of jobs.list(owner)) {
        const title = subject(run.formalization?.original || run.title);
        const stages = [
          { label: '准备环境', at: run.timings?.preparing },
          { label: '构造证明', at: run.timings?.solving },
          { label: '验收', at: run.timings?.evaluating },
        ].flatMap(({ label, at }) => (at ? [{ label, at }] : []));
        touch(run.updatedAt);
        const report = run.result?.report;
        const snapshot = runTokens(report) !== null ? report : run.observation?.inspection;
        const tokens = runTokens(snapshot);
        add(research, tokens);
        activities.push({
          kind: 'research',
          title,
          step: researchStep(run),
          updated: run.updatedAt,
          position: run.queue?.position,
          round: run.events?.findLast(event => event.details?.turn != null)?.details?.turn,
          actions: run.actions?.count,
          stages,
          at: run.createdAt,
          finished: run.finishedAt,
          model: run.model,
          status: run.status,
          tokens,
          ...breakdown(record(snapshot)?.usage, tokens),
        });
        for (const { key, explanation: saved } of storage.listExplanations(owner, run.id)) {
          const item =
            (saved.status === 'running' || saved.status === 'queued') && explanations
              ? (explanations.get(owner, run.id, saved.target, saved.language) ?? saved)
              : saved;
          touch(item.updatedAt);
          const final =
            item.status === 'approved'
              ? evidence(owner + '/explain/' + item.id, () => storage.getExplanationEvidence(owner, run.id, key))
              : null;
          const tokens = latestTotal(item.progress?.tokens, final);
          add(explanation, tokens);
          activities.push({
            kind: 'explanation',
            title,
            step: explanationStep(item),
            updated:
              item.progress && item.progress.updatedAt > item.updatedAt ? item.progress.updatedAt : item.updatedAt,
            position: item.queue?.position,
            round: item.progress?.round,
            at: item.createdAt,
            finished: item.finishedAt,
            model: item.model,
            status: item.status,
            tokens,
          });
        }
      }
      for (const task of formalizations.list(owner)) {
        const title = subject(task.original);
        touch(task.updatedAt);
        const final =
          task.status === 'confirmed' || task.status === 'review'
            ? evidence(owner + '/formalize/' + task.id, () =>
                storage.getRecord(['owners', mathDigest(owner), 'formalizations', task.id, 'evidence.json']),
              )
            : null;
        const tokens = latestTotal(task.progress?.tokens, final);
        add(formalization, tokens);
        activities.push({
          kind: 'formalization',
          title,
          step: formalizationStep(task),
          updated: task.updatedAt,
          position: task.queue?.position,
          round: task.progress?.round,
          at: task.createdAt,
          finished: task.finishedAt,
          model: task.model,
          status: task.status,
          tokens,
        });
        const audit = task.backgroundReview;
        if (audit) {
          const updated = audit.finishedAt ?? audit.startedAt ?? audit.queuedAt;
          touch(updated);
          const usage = audit.result?.session?.usage;
          const tokens = latestTotal(audit.tokens, reportedTotalTokens(usage));
          add(review, tokens);
          const model = record(audit.result?.session)?.model;
          activities.push({
            kind: 'review',
            title,
            updated,
            step: '核对原题与 Lean 陈述是否一致',
            at: audit.queuedAt ?? audit.startedAt,
            finished: audit.finishedAt,
            model: typeof model === 'string' ? model : undefined,
            status: audit.status,
            tokens,
            ...breakdown(usage, tokens),
          });
        }
      }
      const usage = {
        research,
        formalization,
        review,
        explanation,
        chat: { count: chat?.count ?? 0, reported: chat?.reported ?? 0, tokens: chat?.tokens ?? 0 },
      };
      return {
        username: account.username ?? alias,
        email: account.email,
        createdAt: account.createdAt,
        termsAt: account.termsAt,
        suspendedAt: account.suspendedAt,
        sharedChats: adminChatSummaries(storage, owner),
        activities: activities.sort((a, b) => (b.at ?? '').localeCompare(a.at ?? '')),
        firstLoginAt: account.firstLoginAt,
        firstRunAt: account.firstRunAt,
        firstAcceptedAt: account.firstAcceptedAt,
        admin: auth.isAdmin(login),
        access: { community, workbench, needsTerms, westlake },
        imported: 'communityImportId' in account && Boolean(account.communityImportId),
        status: account.suspendedAt ? 'suspended' : workbench ? 'active' : community ? 'community' : 'restricted',
        lastActivity: lastActivity || undefined,
        usage,
        tokens: Object.values(usage).reduce((sum, item) => sum + item.tokens, 0),
      };
    });
    evidenceTotals = next;
    return { accounts, updatedAt: new Date().toISOString() };
  };
}
