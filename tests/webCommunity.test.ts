import { cubeTactic, fifthTactic } from './helpers/residueFixture';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { practiceProofs } from './communityPracticeProofs';
import {
  handleCommunityRequest,
  communityLeanGuard,
  communitySubmissionReason,
  communityTaskModule,
  dailyPracticeId,
  WebCommunity,
} from '../apps/web/community';
import { createWebService } from '../apps/web/server';
import { readWebConfig } from '../apps/web/config';
import { projectFirstSolve } from '../apps/web/practiceRewards';
import { WebStorage } from '../apps/web/storage';
import type { WebPrecheckRunner } from '../apps/web/precheck';
import type { WebRunner } from '../apps/web/runner';
import { bulletinSource, bulletinSourceText, premiseCheckSource, premiseIssues } from '../apps/web/shared';
import type { WebSession, WorkerInput, WorkerMessage } from '../apps/web/shared';

const good = (id = 'T1') =>
  `import TheoremOSCommunity.${id}\n\ntheorem solution : TheoremOSCommunity.${id}.Goal := by\n  trivial\n`;
const bad = (id = 'T1') =>
  `import TheoremOSCommunity.${id}\n\ntheorem solution : TheoremOSCommunity.${id}.Goal := by\n  simp\n`;
const contribution = {
  title: 'Cubes modulo six',
  description: 'Show that cubing preserves every residue modulo six.',
  topic: 'Number theory',
  difficulty: 800,
  environment: 'standard',
  source: 'Original',
  statement: '∀ n : Nat, n ^ 3 % 6 = n % 6',
  prelude: '',
  hint: 'Reduce the base modulo six.',
  proof: 'intro n\n' + cubeTactic + ' -- private reference',
};
/** Stands in for the sandbox: a proof "passes" the host query for a known reference or a `trivial` sentinel. */
function fakeRunner() {
  const calls: Parameters<WebPrecheckRunner>[0][] = [];
  const runner: WebPrecheckRunner = async input => {
    calls.push(input);
    if (!input.candidateTarget) return { output: '', exitCode: 0, timedOut: false };
    const passes = input.source.includes('trivial') || input.source.includes('Nat.pow_mod');
    return passes
      ? { output: '', exitCode: 0, timedOut: false, checkedTarget: input.candidateTarget.name }
      : {
          output: JSON.stringify({ severity: 'error', pos: { line: 4, column: 2 }, data: 'simp made no progress' }),
          exitCode: 1,
          timedOut: false,
        };
  };
  return { runner, calls };
}

describe('community Lean guard', () => {
  const task = { module: 'TheoremOSCommunity.T1', environment: 'standard' as const };
  it('accepts a top-level solution that imports the task module', () => {
    expect(communitySubmissionReason(task, good())).toBeUndefined();
    expect(
      communitySubmissionReason(task, `${good()}\n-- #eval in a comment is fine\ntheorem helper : True := trivial\n`),
    ).toBeUndefined();
    expect(
      communitySubmissionReason(task, good().replace('by\n', 'by\n  set_option maxHeartbeats 400000 in\n')),
    ).toBeUndefined();
  });
  it('rejects code execution, parser changes, kernel shortcuts and namespace hijacks', () => {
    const cases: [string, RegExp][] = [
      [`${good()}#eval IO.println "x"\n`, /#eval/u],
      [`${good()}run_cmd pure ()\n`, /run_cmd/u],
      [`${good()}macro "x" : term => \`(True)\n`, /macro/u],
      [`${good()}notation "G" => True\n`, /notation/u],
      [`${good()}axiom cheat : False\n`, /axiom/u],
      [good().replace('trivial', 'native_decide'), /native_decide/u],
      [good().replace('by\n', 'by\n  set_option debug.skipKernelTC true in\n'), /debug\.skipKernelTC/u],
      [`${good()}initialize pure ()\n`, /initialize/u],
      [`${good()}unsafe def f : Nat := 0\n`, /unsafe/u],
      [`${good()}namespace TheoremOSCommunity.T1\nend TheoremOSCommunity.T1\n`, /命名空间/u],
      [`${good()}def X.TheoremOSCommunity.T1.Goal : Prop := True\n`, /命名空间/u],
      [`import Lean\n${good()}`, /导入 Lean/u],
      [good().replace('import TheoremOSCommunity.T1\n', ''), /import TheoremOSCommunity\.T1/u],
      [good().replace('solution', 'answer'), /theorem solution/u],
      [good().replace('theorem solution', 'namespace A\ntheorem solution') + 'end A\n', /theorem solution/u],
    ];
    for (const [source, reason] of cases) expect(communitySubmissionReason(task, source), source).toMatch(reason);
    expect(
      communityLeanGuard('import Mathlib.Data.Nat.Basic\n', { allowedImports: name => name.startsWith('Mathlib') }),
    ).toBeUndefined();
  });
  it('freezes the goal as a Prop definition in its own module', () => {
    const built = communityTaskModule(
      'T7',
      'mathlib',
      'def residue (n : Nat) := n % 6',
      '∀ n, residue (n ^ 3) = residue n',
    );
    expect(built).toMatchObject({ module: 'TheoremOSCommunity.T7', file: 'TheoremOSCommunity/T7.lean' });
    expect(built.source).toBe(
      'import Mathlib\n\nnamespace TheoremOSCommunity.T7\n\ndef residue (n : Nat) := n % 6\n\ndef Goal : Prop :=\n  ∀ n, residue (n ^ 3) = residue n\n\nend TheoremOSCommunity.T7\n',
    );
  });
});
describe('community service', () => {
  let clock = Date.parse('2026-11-29T00:00:00Z');
  const admin = { key: 'a'.repeat(64), admin: true },
    alice = { key: 'b'.repeat(64) },
    bob = { key: 'c'.repeat(64) };
  const setup = (storage = new WebStorage(), runner = fakeRunner()) => {
    const community = new WebCommunity(storage, runner.runner, { now: () => clock });
    community.setProfile(alice, { handle: 'alice' });
    community.setProfile(bob, { handle: 'bob' });
    return { community, storage, ...runner };
  };
  const publish = (community: WebCommunity, statement = contribution.statement) =>
    community.createTask(admin, { title: contribution.title, environment: 'standard', statement, basePoints: 5 });

  async function contribute(service: WebCommunity, author = alice) {
    const { draft } = service.saveDraft(author, contribution);
    service.checkDraft(author, draft.id, { revision: draft.revision });
    await service.settled();
    service.publishDraft(author, draft.id, { revision: draft.revision, acknowledged: true });
    const problem = service.practice().problems.find(item => item.id === draft.id)!;
    return { taskId: draft.id, digest: problem.digest, proof: 'trivial' };
  }

  async function round(service: WebCommunity, start: number) {
    service.setProfile(admin, { handle: 'organizer' });
    const { draft } = service.saveDraft(admin, {
      ...contribution,
      title: 'Secret lemma',
      statement: '∀ n : Nat, n ^ 5 % 30 = n % 30',
      proof: 'intro n\n' + fifthTactic + ' -- private reference',
    });
    const problems = [{ id: draft.id, revision: draft.revision }];
    const input = {
      title: 'Weekly 1',
      startsAt: new Date(start).toISOString(),
      minutes: 60,
      problems,
      acknowledged: true,
    };
    expect(() => service.scheduleContest(admin, input)).toThrow(/校验/u);
    service.checkDraft(admin, draft.id, { revision: draft.revision });
    await service.settled();
    expect(() => service.scheduleContest(alice, input)).toThrow(/管理员/u);
    expect(() => service.scheduleContest(admin, { ...input, problems: [...problems, ...problems] })).toThrow(/重复/u);
    const { id } = service.scheduleContest(admin, input);
    return { id, draft, input };
  }

  async function ratedRound(service: WebCommunity, start: number, number: number) {
    const { draft } = service.saveDraft(admin, { ...contribution, statement: `${number} = ${number}` });
    service.checkDraft(admin, draft.id, { revision: 1 });
    await service.settled();
    const { id } = service.scheduleContest(admin, {
      title: `Rated ${number}`,
      startsAt: new Date(start).toISOString(),
      minutes: 15,
      rated: true,
      acknowledged: true,
      problems: [{ id: draft.id, revision: 1 }],
    });
    return {
      id,
      send: (actor: typeof alice, proof = 'trivial') => {
        const problem = service.contest(id).problems[0]!;
        return service.submitContest(actor, id, { taskId: problem.id, digest: problem.digest, proof });
      },
    };
  }

  it('requires an accepted invitation to open group data and keeps invites private across restarts', async () => {
    const { community, storage, runner } = setup();
    const root = '/api/community/groups';
    const create = {
      path: root,
      method: 'POST',
      actor: alice,
      writable: true,
      body: async () => ({ name: 'Lean Club' }),
    };
    for (const [override, status] of [
      [{ actor: undefined }, 401],
      [{ viaToken: true }, 403],
      [{ writable: false }, 503],
    ] as const)
      await expect(handleCommunityRequest(community, { ...create, ...override })).rejects.toMatchObject({ status });
    const { id } = (await handleCommunityRequest(community, create)).body as { id: string };
    const view = { ...create, method: 'GET', path: `${root}/${id}`, actor: bob };
    await expect(handleCommunityRequest(community, { ...view, viaToken: true })).rejects.toMatchObject({ status: 403 });
    community.changeGroup(alice, id, { action: 'invite', handle: 'Bob' });
    expect(community.studyGroups(admin).groups).toEqual([]);
    expect(community.studyGroups(bob).groups).toEqual([{ id, name: 'Lean Club', role: 'invited', host: 'alice' }]);
    await expect(handleCommunityRequest(community, view)).rejects.toMatchObject({ status: 404 });
    const invite = community.notifications(bob).items[0]!;
    expect(invite).toMatchObject({ kind: 'group', groupId: id, read: false });
    community.notifications(bob, [invite.id]);
    community.setProfile(bob, { handle: 'new_bob' });
    const service = new WebCommunity(storage, runner, { now: () => clock });
    expect(service.notifications(bob).unread).toBe(0);
    service.changeGroup(bob, id, { action: 'respond', accept: true });
    expect(service.notifications(bob).items).toEqual([]);
    const detail = service.studyGroup(bob, id);
    expect(detail.members.map(member => member.name)).toEqual(['alice', 'new_bob']);
    expect(detail).not.toHaveProperty('invitations');
    expect(JSON.stringify(detail)).not.toMatch(/[a-f0-9]{64}/u);
    expect(() => service.changeGroup(bob, id, { action: 'invite', handle: 'alice' })).toThrow(/组长/u);
    service.changeGroup(alice, id, { action: 'remove', member: detail.members[1]!.id });
    expect(() => service.studyGroup(bob, id)).toThrow(/未找到/u);
    service.changeGroup(alice, id, { action: 'invite', handle: 'new_bob' });
    service.changeGroup(bob, id, { action: 'respond', accept: false });
    expect(service.studyGroups(bob).groups).toEqual([]);
  });

  it('requests a public handle for the first research group only when the profile is missing', () => {
    const { community } = setup();
    const group = { name: 'Fluid dynamics', research: true };
    expect(community.studyGroups(admin).handle).toBeUndefined();
    expect(() => community.createGroup(admin, group)).toThrow(/公开名称/u);
    community.setProfile(admin, { handle: 'analyst' });
    expect(community.studyGroups(admin).handle).toBe('analyst');
    const { id } = community.createGroup(admin, group);
    expect(community.studyGroups(admin).groups).toMatchObject([{ id, research: true }]);
  });

  it('shares research claims, credits only the verified lemma and keeps research out of bounty rankings', async () => {
    const { community, storage } = setup();
    const desk = () => community.researchDesk('goldbach', alice);
    const goal = desk().tasks.find(task => task.id === 'L104')!;
    expect(goal.research.dependsOn).toEqual(['L101', 'L102', 'L103']);
    community.claim(alice, goal.id);
    community.claim(bob, goal.id);
    expect(
      desk()
        .tasks.find(task => task.id === goal.id)
        ?.workers.filter(worker => worker.mine),
    ).toHaveLength(1);
    const publicView = community.researchDesk('goldbach');
    expect(publicView.tasks.find(task => task.id === goal.id)?.workers).toHaveLength(2);
    expect(JSON.stringify(publicView)).not.toContain(alice.key);
    const note = { action: 'approach', taskId: goal.id, title: 'A reduction', body: 'Split by size.' };
    expect(() => community.changeProof(alice, 'twin-primes', note)).toThrow();
    const root = community.changeProof(alice, 'goldbach', note).steps[0]!;
    const reply = community.changeProof(bob, 'goldbach', {
      action: 'reply',
      kind: 'gap',
      parentId: root.id,
      body: 'Check the endpoint.',
    });
    expect(reply.steps[1]?.taskId).toBe(goal.id);
    community.submit(alice, { taskId: goal.id, source: good(goal.id) });
    await community.settled();
    expect(
      desk()
        .tasks.filter(task => task.status === 'solved')
        .map(task => task.id),
    ).toEqual([goal.id]);
    expect(desk().tasks.find(task => task.id === goal.id)).toMatchObject({
      workers: [],
      currentPoints: 0,
      solver: 'alice',
    });
    expect(desk().activity[0]).toMatchObject({ kind: 'accepted', taskId: goal.id });
    const contributors = community.researchContributors(alice);
    const proofs = contributors.members.flatMap(member => member.credits.filter(item => item.kind === 'verified'));
    expect(proofs).toMatchObject([{ taskId: 'L104', problemId: 'goldbach', title: goal.title }]);
    expect(contributors.members.find(member => member.mine)?.credits).toContainEqual(proofs[0]);
    expect(community.standings().all).toEqual([]);
    expect(community.contributors().all).toEqual([]);
    expect(community.overview()).toMatchObject({ tasks: [], activity: [], people: [] });
    expect(community.researchDesk('twin-primes').tasks).toEqual([]);
    const replay = new WebCommunity(storage);
    expect(replay.researchDesk('goldbach').tasks.filter(task => task.id === goal.id)).toHaveLength(1);
    expect(replay.task(goal.id).solution?.source).toBe(good(goal.id));
    expect(replay.researchContributors(alice).members).toEqual(contributors.members);
    await replay.close();
  });

  it('requires reviewed, same-problem predecessors for researcher-published lemmas', async () => {
    const { community } = setup();
    const research = { problemId: 'goldbach', route: 'Reduction', dependsOn: ['L101'] };
    const task = { title: 'Reduction', statement: 'True', environment: 'standard', research };
    await expect(community.createTask(alice, task)).rejects.toMatchObject({ status: 403 });
    await expect(
      community.createTask(admin, { ...task, research: { ...research, problemId: 'lehmer' } }),
    ).rejects.toMatchObject({ status: 400 });
    const result = await community.createTask(admin, task);
    expect(community.researchDesk('goldbach').tasks.some(item => item.id === result.task.id)).toBe(true);
    expect(() => community.withdrawTask(admin, 'L101')).toThrow();
    community.withdrawTask(admin, result.task.id);
    await expect(
      community.createTask(admin, { ...task, research: { ...research, dependsOn: [result.task.id] } }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('credits only current public arguments and peer reviews, once per person and problem', async () => {
    const { community } = setup();
    const post = { action: 'approach', title: 'Estimate', body: 'Exploratory bounds.' };
    const first = community.changeProof(alice, 'goldbach', post).steps[0]!;
    const second = community.changeProof(alice, 'goldbach', { ...post, title: 'Second approach' }).steps.at(-1)!;
    const reply = { action: 'review', verdict: 'missing', body: 'Specify the constants.' };
    for (const step of [first, second]) community.changeProof(bob, 'goldbach', { ...reply, id: step.id });
    community.changeProof(bob, 'goldbach', {
      action: 'reply',
      kind: 'reference',
      parentId: first.id,
      body: 'A reference.',
    });
    const view = {
      method: 'GET',
      path: '/api/community/research/contributors',
      writable: false,
      body: async () => ({}),
    };
    const result = community.researchContributors(bob);
    expect(community.overview()).toMatchObject({ researchContributors: true });
    expect(await handleCommunityRequest(community, { ...view, actor: bob })).toEqual({ status: 200, body: result });
    expect(result.members).toMatchObject([
      { name: 'alice', mine: false, credits: [{ kind: 'approach', stepId: second.id }] },
      { name: 'bob', mine: true, credits: [{ kind: 'review', stepId: second.id }] },
    ]);
    const publicView = community.researchContributors();
    expect(publicView.members.every(member => !member.mine)).toBe(true);
    for (const request of [view, { ...view, actor: bob, viaToken: true }]) {
      expect((await handleCommunityRequest(community, request)).body).toEqual(publicView);
    }
    const json = JSON.stringify(publicView);
    for (const privateValue of [alice.key, bob.key, post.body, reply.body]) expect(json).not.toContain(privateValue);
    community.changeProof(alice, 'goldbach', { action: 'withdraw', id: second.id });
    expect(
      community
        .researchContributors()
        .members.flatMap(member => member.credits.map(item => 'stepId' in item && item.stepId)),
    ).toEqual([first.id, first.id]);
    const revised = community
      .changeProof(alice, 'goldbach', {
        action: 'revise',
        id: first.id,
        summary: 'With constants',
        body: 'Bounded by five.',
      })
      .steps.at(-1)!;
    expect(community.researchContributors().members).toMatchObject([
      { name: 'alice', credits: [{ stepId: revised.id }] },
    ]);
    await publish(community);
    community.submit(bob, { taskId: 'T1', source: good() });
    await community.settled();
    expect(community.overview().people).toHaveLength(1);
    expect(community.researchContributors().members).toHaveLength(1);
  });

  it('pins a report to validated sections, scopes feedback and refuses competing decisions on an old edition', () => {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const editor = { ...alice, account: true };
    const reader = { ...bob, account: true };
    const post = (actor: typeof editor | typeof reader, input: unknown) => community.changeProof(actor, problem, input);
    const root = post(editor, { action: 'approach', title: 'Bounds', body: 'Even integers' }).steps[0]!;
    const lemma = post(reader, {
      action: 'reply',
      kind: 'lemma',
      parentId: root.id,
      body: 'Assume a local bound.',
    }).steps.at(-1)!;
    const proof = post(reader, {
      action: 'reply',
      kind: 'step',
      parentId: lemma.id,
      body: 'Compare the exponents.',
    }).steps.at(-1)!;
    const first = { rootId: root.id, sectionId: lemma.id };
    const second = { rootId: root.id, sectionId: proof.id };
    const publish = {
      action: 'publishReport',
      title: 'Conditional reduction',
      body: 'Subject to local estimates.',
      picks: [first],
    };
    expect(() => post(editor, { ...publish, picks: [first, first] })).toThrow();
    expect(() => post(editor, { ...publish, picks: [{ ...first, rootId: lemma.id }] })).toThrow();
    expect(() => post(editor, { ...publish, picks: [{ ...first, sectionId: root.id }] })).toThrow();
    expect(() => community.changeProof(editor, 'twin-primes', publish)).toThrow();
    expect(() => community.changeProof({ ...editor, account: false }, problem, publish)).toThrow();
    const report = post(editor, publish).reports![0]!;
    const target = { reportId: report.id, editionId: report.editions[0]!.id };
    const review = { ...target, action: 'reviewReport', kind: 'objection', body: 'State the implicit constants.' };
    expect(() => post(editor, review)).toThrow(/编者/u);
    const comment = post(reader, review).reports![0]!.editions[0]!.feedback[0]!;
    const remove = { ...target, action: 'withdrawReportFeedback', feedbackId: comment.id };
    expect(() => post(editor, remove)).toThrow(/无权/u);
    expect(post(reader, remove).reports![0]!.editions[0]!.feedback).toHaveLength(0);
    post(reader, review);
    const propose = {
      ...target,
      action: 'proposeReport',
      picks: [first, second],
      body: 'Include the exponent comparison.',
    };
    expect(() => post(reader, { ...propose, picks: [first] })).toThrow(/顺序/u);
    const proposal = post(reader, propose).reports![0]!.editions[0]!.feedback.at(-1)!;
    expect(() => post(reader, propose)).toThrow(/待处理/u);
    const decide = { ...target, action: 'decideReport', feedbackId: proposal.id, decision: 'accepted' };
    expect(() => post(reader, decide)).toThrow(/编者/u);
    post(editor, decide);
    expect(() => post(editor, decide)).toThrow(/新版/u);
    expect(() => post(reader, review)).toThrow(/新版/u);
    const saved = new WebCommunity(storage).publicProof(problem);
    expect(saved.viewerId).toBeUndefined();
    expect(saved.reports![0]!.editions).toMatchObject([
      { picks: [first], feedback: [{ body: review.body }, { decision: 'accepted' }] },
      { picks: [first, second], feedback: [], author: proposal.author, proposalId: proposal.id },
    ]);
    expect(JSON.stringify(saved.reports)).not.toContain(editor.key);
  });

  it('rechecks report sections at acceptance and keeps the original after a decline', () => {
    const { community } = setup();
    const change = (actor: typeof alice, input: unknown) =>
      community.changeProof({ ...actor, account: true }, 'goldbach', input);
    const root = change(alice, { action: 'approach', title: 'Route', body: 'A reduction.' }).steps[0]!;
    const pick = (body: string) => ({
      rootId: root.id,
      sectionId: change(bob, { action: 'reply', parentId: root.id, kind: 'step', body }).steps.at(-1)!.id,
    });
    const first = pick('Local estimates.');
    const added = pick('Uniform estimates.');
    const report = change(alice, { action: 'publishReport', title: 'Bounds', body: 'Local bounds.', picks: [first] })
      .reports![0]!;
    const target = { reportId: report.id, editionId: report.editions[0]!.id };
    const proposed = change(bob, { action: 'proposeReport', ...target, picks: [first, added], body: 'Uniformity.' });
    const feedbackId = proposed.reports![0]!.editions[0]!.feedback[0]!.id;
    change(bob, { action: 'withdraw', id: added.sectionId });
    const decision = { action: 'decideReport', ...target, feedbackId };
    expect(() => change(alice, { ...decision, decision: 'accepted' })).toThrow(/撤回/u);
    expect(change(alice, { ...decision, decision: 'declined' }).reports![0]!.editions).toHaveLength(1);
    expect(() => change(alice, { ...decision, decision: 'accepted' })).toThrow(/处理/u);
  });

  it('restricts signed annotation responses to the author and rejects stale replies and withdrawals', () => {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const { id } = community.changeProof(alice, problem, { action: 'approach', title: 'Bound', body: 'Even N' })
      .steps[0]!;
    const note = { action: 'annotate', id, start: 0, end: 4, quote: 'Even', intent: 'question', body: 'Why even?' };
    const annotationId = community.changeProof(bob, problem, note).steps[0]!.annotations![0]!.id;
    const answer = { action: 'respondAnnotation', id, annotationId, body: 'By parity.', reference: 'Lemma 1' };
    expect(() => community.changeProof(bob, problem, answer)).toThrow(/本段作者/u);
    expect(() => community.changeProof(alice, problem, { ...answer, body: ' ' })).toThrow();
    const first = community.changeProof(alice, problem, answer).steps[0]!.annotations![0]!.response!;
    expect(first).toMatchObject({ annotationId, author: { name: 'alice' }, reference: 'Lemma 1' });
    const replay = new WebCommunity(storage);
    expect(replay.publicProof(problem).steps[0]!.annotations![0]!.response).toEqual(first);
    expect(() => replay.changeProof(alice, problem, answer)).toThrow(/已变更/u);
    const remove = { action: 'withdrawAnnotationResponse', id, annotationId, responseId: first.id };
    expect(() => replay.changeProof(bob, problem, remove)).toThrow(/无权/u);
    expect(replay.changeProof(alice, problem, remove).steps[0]!.annotations![0]!.response).toBeUndefined();
    replay.changeProof(alice, problem, answer);
    expect(() => replay.changeProof(alice, problem, remove)).toThrow(/已变更/u);
    replay.changeProof(alice, problem, { action: 'revise', id, body: 'Even N > 2', summary: 'Range' });
    expect(() => replay.changeProof(alice, problem, answer)).toThrow(/新版/u);
    replay.changeProof(bob, problem, { action: 'withdrawAnnotation', id, annotationId });
    expect(JSON.stringify(replay.publicProof(problem))).not.toMatch(/By parity|Lemma 1|Why even/u);
  });

  it('archives only public source material, rejects stale requests and preserves editions across restarts', async () => {
    const { community, storage } = setup();
    const actor = { ...alice, account: true };
    const problem = 'goldbach';
    const post = (action: unknown) => community.changeProof(actor, problem, action).steps.at(-1)!;
    const root = post({ action: 'approach', title: 'Bounds', body: 'A conditional reduction.' });
    const gap = post({ action: 'reply', parentId: root.id, kind: 'gap', body: 'Does the estimate hold uniformly?' });
    post({ action: 'approach', title: 'Elsewhere', body: 'Unrelated discussion.' });
    const source = () =>
      createHash('sha256')
        .update(bulletinSourceText(bulletinSource(community.publicProof(problem, actor).steps, root.id)!))
        .digest('hex')
        .slice(0, 16);
    const path = `/api/community/research/${problem}/bulletins/${root.id}`;
    const body = { action: 'archiveBulletin', source: source() };
    const context = { path, method: 'POST', actor, writable: true, body: async () => body };
    await expect(handleCommunityRequest(community, { ...context, viaToken: true })).rejects.toThrow();
    await expect(handleCommunityRequest(community, { ...context, writable: false })).rejects.toThrow();
    expect(() => community.archiveBulletin(alice, problem, root.id, body)).toThrow();
    expect(() => community.archiveBulletin(actor, problem, root.id, { ...body, steps: [] })).toThrow();
    await expect(handleCommunityRequest(community, context)).resolves.toMatchObject({
      status: 200,
      body: { id: body.source },
    });
    community.changeProof(bob, problem, { action: 'helpful', id: root.id, enabled: true });
    expect(source()).toBe(body.source);
    community.archiveBulletin(actor, problem, root.id, body);
    expect(community.bulletinEditions(problem, root.id)).toHaveLength(1);
    const reply = post({ action: 'reply', parentId: gap.id, kind: 'step', body: 'Only for bounded parameters.' });
    expect(() => community.archiveBulletin(actor, problem, root.id, body)).toThrow(/变化/u);
    const second = community.archiveBulletin(actor, problem, root.id, { ...body, source: source() });
    const replay = new WebCommunity(storage);
    expect(replay.bulletinEditions(problem, root.id).map(item => item.id)).toEqual([second.id, body.source]);
    const first = replay.readBulletin(problem, root.id, body.source);
    expect(first.steps.map(step => step.id)).toEqual([root.id, gap.id]);
    expect(first.steps[0]).toMatchObject({ mine: false, canWithdraw: false, helpful: 0 });
    await expect(
      handleCommunityRequest(replay, { ...context, actor: undefined, method: 'GET', path: path + '/' + body.source }),
    ).resolves.toMatchObject({ body: first });
    expect(() => replay.readBulletin('twin-primes', root.id, body.source)).toThrow();
    post({ action: 'withdraw', id: reply.id });
    expect(() => replay.readBulletin(problem, root.id, second.id)).toThrow(/撤回/u);
    expect(replay.readBulletin(problem, root.id, body.source)).toEqual(first);
  });

  function premiseDiscussion() {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const reviewer = { key: 'd'.repeat(64) };
    community.setProfile(reviewer, { handle: 'Dana' });
    const post = (actor: typeof alice, input: unknown) => community.changeProof(actor, problem, input).steps;
    const root = post(bob, { action: 'approach', title: 'Counting', body: 'Assume a uniform bound.' })[0]!;
    const lemma = post(bob, {
      action: 'reply',
      parentId: root.id,
      kind: 'lemma',
      dependsOn: [root.id],
      body: 'Bound the exception set.',
    })[1]!;
    const target = post(alice, {
      action: 'reply',
      parentId: root.id,
      kind: 'step',
      dependsOn: [lemma.id],
      body: 'Thus finitely many exceptions.',
    })[2]!;
    const challenge = { action: 'review', id: root.id, verdict: 'missing', body: 'Which threshold?' };
    post(alice, challenge);
    const live = post(alice, { ...challenge, id: lemma.id });
    const issues = premiseIssues(target, new Map(live.map(item => [item.id, item])));
    const source = createHash('sha256').update(premiseCheckSource(target, issues)).digest('hex').slice(0, 16);
    const note = post(alice, { action: 'checkPremises', id: target.id, source, body: 'Conditional only.' })[2]!
      .premiseChecks![0]!;
    const reply = {
      action: 'replyPremiseCheck',
      id: target.id,
      checkId: note.id,
      premiseId: root.id,
      verdict: 'concern',
      condition: 'A common threshold',
      body: 'The two ranges must overlap.',
    };
    return { community, problem, storage, post, reviewer, root, lemma, target, challenge, reply };
  }

  it('opens one independent research question per current concern, without asserting a logical dependency', () => {
    const { community, problem, storage, post, reviewer, target, reply } = premiseDiscussion();
    const peer = post(bob, reply)[2]!.premiseChecks![0]!.replies![0]!;
    const create = {
      action: 'createSubproblem',
      id: target.id,
      checkId: reply.checkId,
      replyId: peer.id,
      title: '  Uniformity  ',
      body: 'Is there a threshold independent of the parameter?',
      reference: 'Section 2',
    };
    expect(() => post(reviewer, { ...create, body: '  ' })).toThrow();
    expect(() => post(reviewer, { ...create, title: '  ' })).toThrow();
    expect(() => post(reviewer, { ...create, premiseId: target.id })).toThrow();
    expect(() => post(reviewer, { ...create, id: reply.premiseId })).toThrow(/分歧/u);
    const question = post(reviewer, create).at(-1)!;
    expect(question).toMatchObject({
      kind: 'gap',
      parentId: target.id,
      author: { name: 'Dana' },
      title: 'Uniformity',
      subproblem: { checkId: reply.checkId, replyId: peer.id, premiseId: reply.premiseId },
    });
    expect(question.dependsOn).toBeUndefined();
    expect(() => post(alice, create)).toThrow(/已有研究子问题/u);
    for (const kind of ['step', 'counterexample', 'reference'])
      post(alice, { action: 'reply', kind, parentId: question.id, body: 'Contribution: ' + kind });
    const replay = new WebCommunity(storage).publicProof(problem).steps;
    expect(replay.filter(item => item.parentId === question.id).map(item => item.kind)).toEqual([
      'step',
      'counterexample',
      'reference',
    ]);
    const published = bulletinSource(replay, reply.premiseId)!;
    expect(published.map(item => item.id)).toContain(question.id);
    expect(published.find(item => item.id === question.id)?.gapResolution).toBeUndefined();
    post(bob, { action: 'withdrawPremiseReply', id: target.id, checkId: reply.checkId, replyId: peer.id });
    const remaining = community.publicProof(problem).steps;
    expect(JSON.stringify(remaining)).not.toContain(peer.condition);
    expect(remaining.find(item => item.id === question.id)?.body).toBe(create.body);
    expect(() => post(reviewer, create)).toThrow(/分歧已变更/u);
  });

  it('never opens a question on an agreement, an outdated note or a superseded argument', () => {
    const { post, reviewer, reply, target, challenge } = premiseDiscussion();
    const create = (replyId: string) => ({
      action: 'createSubproblem',
      id: target.id,
      checkId: reply.checkId,
      replyId,
      title: 'Threshold',
      body: 'Can the threshold be chosen uniformly?',
    });
    const agree = post(reviewer, { ...reply, verdict: 'agree', condition: undefined })[2]!.premiseChecks![0]!
      .replies![0]!;
    expect(() => post(alice, create(agree.id))).toThrow(/分歧/u);
    const peer = post(bob, reply)[2]!.premiseChecks![0]!.replies!.at(-1)!;
    const question = post(bob, create(peer.id)).at(-1)!;
    const removed = post(bob, { action: 'withdraw', id: question.id }).at(-1)!;
    expect(removed.subproblem).toBeUndefined();
    expect(removed.title).toBeUndefined();
    expect(post(bob, create(peer.id)).at(-1)?.id).not.toBe(question.id);
    post(alice, { ...challenge, body: 'New parameters.' });
    expect(() => post(bob, create(peer.id))).toThrow(/分歧已变更/u);
    post(alice, { action: 'revise', id: target.id, body: 'Updated argument.', summary: 'New case.' });
    expect(() => post(bob, create(peer.id))).toThrow(/新版/u);
  });

  it('keeps independent peer responses on specific premises, separate from reviews and viewer flags', () => {
    const { community, problem, storage, post, reviewer, lemma, target, reply } = premiseDiscussion();
    expect(() => post(alice, reply)).toThrow(/自己的/u);
    expect(() => post(bob, { ...reply, premiseId: target.id })).toThrow(/已变更/u);
    expect(() => post(bob, { ...reply, condition: undefined })).toThrow(/条件/u);
    expect(() => post(bob, { ...reply, condition: '   ' })).toThrow();
    expect(() => post(bob, { ...reply, verdict: 'agree' })).toThrow(/条件/u);
    expect(() => post(bob, { ...reply, body: '  ' })).toThrow();
    const mine = post(bob, reply)[2]!.premiseChecks![0]!.replies![0]!;
    expect(mine).toMatchObject({ mine: true, canWithdraw: true, author: { name: 'bob' }, condition: reply.condition });
    expect(() => post(bob, reply)).toThrow(/已回应/u);
    const agree = { ...reply, verdict: 'agree', condition: undefined, body: 'The threshold is assumed fixed.' };
    post(bob, { ...agree, premiseId: lemma.id });
    const seen = post(reviewer, agree);
    const replay = new WebCommunity(storage).publicProof(problem).steps;
    expect(replay[2]!.reviews).toBeUndefined();
    const replies = replay[2]!.premiseChecks![0]!.replies!;
    expect(replies.map(item => item.verdict)).toEqual(['concern', 'agree', 'agree']);
    expect(replies.every(item => !item.mine && !item.canWithdraw)).toBe(true);
    expect(bulletinSourceText(bulletinSource(seen, reply.premiseId)!)).toBe(
      bulletinSourceText(bulletinSource(replay, reply.premiseId)!),
    );
    expect(JSON.stringify(replay)).not.toContain(bob.key);
    expect(community.publicProof(problem, alice).steps[2]!.premiseChecks![0]!.replies![0]?.canWithdraw).toBe(false);
  });

  it('rejects responses to stale author notes and revokes archived replies by exact id', () => {
    const { community, problem, post, reviewer, challenge, reply, root } = premiseDiscussion();
    const saved = post(bob, reply);
    const replyId = saved[2]!.premiseChecks![0]!.replies![0]!.id;
    const source = createHash('sha256')
      .update(bulletinSourceText(bulletinSource(saved, root.id)!))
      .digest('hex')
      .slice(0, 16);
    const archive = community.archiveBulletin({ ...alice, account: true }, problem, root.id, {
      action: 'archiveBulletin',
      source,
    });
    const withdraw = { action: 'withdrawPremiseReply', id: reply.id, checkId: reply.checkId, replyId };
    expect(() => post(alice, withdraw)).toThrow(/无权/u);
    expect(() => post(reviewer, withdraw)).toThrow(/无权/u);
    post(bob, withdraw);
    post(bob, reply);
    expect(() => post(bob, withdraw)).toThrow(/已撤回/u);
    expect(() => community.readBulletin(problem, root.id, archive.id)).toThrow(/撤回/u);
    const changed = post(alice, { ...challenge, body: 'What if the parameter varies?' });
    expect(() => post(reviewer, reply)).toThrow(/已变更/u);
    const nextId = changed[2]!.premiseChecks![0]!.replies![0]!.id;
    expect(post(bob, { ...withdraw, replyId: nextId })[2]?.premiseChecks?.[0]?.replies).toBeUndefined();
    post(alice, { action: 'withdrawPremiseCheck', id: reply.id, checkId: reply.checkId });
    expect(() => post(reviewer, reply)).toThrow(/已变更/u);
  });

  it('pins signed author notes to the actual upstream objections and rejects stale or duplicate checks', () => {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const post = (who: typeof alice, action: unknown) => community.changeProof(who, problem, action).steps;
    const root = post(bob, { action: 'approach', title: 'Counting', body: 'A global estimate.' })[0]!;
    const bridge = post(bob, {
      action: 'reply',
      kind: 'lemma',
      parentId: root.id,
      dependsOn: [root.id],
      body: 'Assume uniformity.',
    })[1]!;
    const target = post(alice, {
      action: 'reply',
      kind: 'step',
      parentId: root.id,
      dependsOn: [bridge.id],
      body: 'Conditional bound.',
    })[2]!;
    const read = () => {
      const steps = community.publicProof(problem).steps;
      const step = steps[2]!;
      const issues = premiseIssues(step, new Map(steps.map(item => [item.id, item])));
      const source = createHash('sha256').update(premiseCheckSource(step, issues)).digest('hex').slice(0, 16);
      return { action: 'checkPremises', id: step.id, source, body: 'Only the conditional inequality is used.' };
    };
    expect(() => post(alice, read())).toThrow(/已变更/u);
    const challenge = { action: 'review', id: root.id, verdict: 'missing', body: 'Uniform in which parameters?' };
    post(alice, challenge);
    const stale = read();
    expect(() => post(bob, stale)).toThrow(/只有推导作者/u);
    expect(() => post(alice, { ...stale, body: '  ' })).toThrow();
    post(alice, { ...challenge, body: 'What is the threshold?' });
    expect(() => post(alice, stale)).toThrow(/已变更/u);
    const check = read();
    post(alice, { action: 'helpful', id: root.id, enabled: true });
    const first = post(alice, check)[2]!.premiseChecks![0]!;
    expect(first).toMatchObject({
      author: { name: 'alice' },
      body: check.body,
      issues: [{ id: root.id, direct: false, state: 'disputed' }],
    });
    expect(() => post(alice, read())).toThrow(/已变更/u);
    expect(() => post(alice, check)).toThrow(/已变更/u);
    const revised = post(bob, {
      action: 'revise',
      id: bridge.id,
      summary: 'Scope',
      body: 'Uniform if the constant is fixed.',
    }).at(-1)!;
    const saved = post(alice, read())[2]!;
    expect(saved.premiseChecks).toHaveLength(2);
    expect(saved.premiseChecks![1]?.issues[0]).toMatchObject({ id: bridge.id, state: 'outdated', latest: revised.id });
    const replay = new WebCommunity(storage).publicProof(problem);
    expect(replay.steps[2]?.premiseChecks).toEqual(saved.premiseChecks);
    expect(replay.steps[0]?.reviews?.[0]?.verdict).toBe('missing');
    expect(JSON.stringify(replay)).not.toContain(alice.key);
    const edit = post(alice, {
      action: 'revise',
      id: target.id,
      body: target.body,
      dependsOn: [revised.id],
      summary: 'Use the new version.',
    });
    expect(edit.at(-1)?.premiseChecks).toBeUndefined();
    expect(() => post(alice, read())).toThrow(/新版/u);
  });

  it('revokes archived author notes after withdrawal and erases the notes with their argument', () => {
    const { community } = setup();
    const actor = { ...alice, account: true };
    const problem = 'goldbach';
    const post = (who: typeof alice, input: unknown) => community.changeProof(who, problem, input).steps;
    const outside = post(bob, { action: 'approach', title: 'Earlier work', body: 'Old condition.' })[0]!;
    const target = post(actor, {
      action: 'approach',
      title: 'Bound',
      body: 'If A, then B.',
      dependsOn: [outside.id],
    })[1]!;
    const steps = post(bob, { action: 'withdraw', id: outside.id });
    const issues = premiseIssues(target, new Map(steps.map(item => [item.id, item])));
    const digest = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 16);
    const action = {
      action: 'checkPremises',
      id: target.id,
      body: 'Conditional only.',
      source: digest(premiseCheckSource(target, issues)),
    };
    const checked = post(actor, action);
    const note = checked[1]!.premiseChecks![0]!;
    expect(note.issues).toEqual([{ id: outside.id, direct: true, state: 'withdrawn' }]);
    const edition = community.archiveBulletin(actor, problem, target.id, {
      action: 'archiveBulletin',
      source: digest(bulletinSourceText(bulletinSource(checked, target.id)!)),
    });
    const remove = { action: 'withdrawPremiseCheck', id: target.id, checkId: note.id };
    expect(() => post(bob, remove)).toThrow(/无权/u);
    expect(post(actor, remove)[1]?.premiseChecks).toBeUndefined();
    expect(() => community.readBulletin(problem, target.id, edition.id)).toThrow(/撤回/u);
    post(actor, action);
    expect(() => post(actor, remove)).toThrow(/已变更/u);
    expect(JSON.stringify(post(actor, { action: 'withdraw', id: target.id }))).not.toContain(action.body);
  });

  it('lets only the gap author confirm a specific live direct reply and invalidates superseded confirmations', () => {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const owner = { ...alice, account: true };
    const root = community.changeProof(bob, problem, {
      action: 'approach',
      title: 'Bound',
      body: 'Assume delta positive.',
    }).steps[0]!;
    const gap = community.changeProof(owner, problem, {
      action: 'reply',
      kind: 'gap',
      parentId: root.id,
      body: 'What threshold?',
    }).steps[1]!;
    community.changeProof(owner, problem, { action: 'followRoutes', ids: [root.id], seen: [] });
    const answer = { action: 'reply', kind: 'step', parentId: gap.id, body: 'A conditional bound.' };
    const nested = community.changeProof(bob, problem, { ...answer, kind: 'gap', body: 'Uniformly?' }).steps.at(-1)!;
    expect(community.researchInbox(owner)[0]!.objections).toEqual([]);
    const reply = community.changeProof(bob, problem, answer).steps.at(-1)!;
    const other = community.changeProof(bob, problem, { ...answer, parentId: reply.id }).steps.at(-1)!;
    const confirm = { action: 'resolveGap', id: gap.id, replyId: reply.id, body: 'The threshold is explicit.' };
    expect(community.researchInbox(owner)[0]!.objections).toMatchObject([{ kind: 'gapFollowUp', stepId: gap.id }]);
    expect(() => community.changeProof(bob, problem, confirm)).toThrow(/提出者/u);
    expect(() => community.changeProof(admin, problem, confirm)).toThrow(/提出者/u);
    expect(() => community.changeProof(owner, problem, { ...confirm, id: root.id })).toThrow(/论证缺口/u);
    expect(() => community.changeProof(owner, problem, { ...confirm, replyId: nested.id })).toThrow(/直接回应/u);
    expect(() => community.changeProof(owner, problem, { ...confirm, replyId: other.id })).toThrow(/直接回应/u);
    expect(() => community.changeProof(owner, problem, { ...confirm, body: ' ' })).toThrow();
    const first = community.changeProof(owner, problem, confirm).steps[1]!.gapResolution!;
    expect(first).toMatchObject({ replyId: reply.id, author: gap.author, body: confirm.body });
    const replay = new WebCommunity(storage);
    expect(replay.publicProof(problem).steps[1]!.gapResolution).toEqual(first);
    expect(replay.researchInbox(owner)[0]!.objections).toEqual([]);
    expect(() => replay.changeProof(owner, problem, confirm)).toThrow(/变更/u);
    const undo = { action: 'reopenGap', id: gap.id, resolutionId: first.id };
    expect(() => replay.changeProof(bob, problem, undo)).toThrow(/无权/u);
    replay.changeProof(owner, problem, undo);
    replay.changeProof(owner, problem, confirm);
    expect(() => replay.changeProof(owner, problem, undo)).toThrow(/变更/u);
    const edited = replay.changeProof(bob, problem, {
      action: 'revise',
      id: reply.id,
      summary: 'Range',
      body: 'For fixed delta.',
    });
    expect(edited.steps[1]!.gapResolution).toBeUndefined();
    expect(replay.researchInbox(owner)[0]!.objections).toHaveLength(1);
    expect(() => replay.changeProof(owner, problem, confirm)).toThrow(/新版/u);
    const revised = { ...confirm, replyId: edited.steps.at(-1)!.id };
    replay.changeProof(owner, problem, revised);
    expect(
      replay.changeProof(bob, problem, { action: 'withdraw', id: other.id }).steps[1]!.gapResolution,
    ).toBeDefined();
    const withdrawn = replay.changeProof(bob, problem, { action: 'withdraw', id: revised.replyId });
    expect(JSON.stringify(withdrawn)).not.toContain(confirm.body);
    expect(() => replay.changeProof(owner, problem, revised)).toThrow(/撤回/u);
    replay.changeProof(owner, problem, confirm);
    expect(JSON.stringify(replay.changeProof(owner, problem, { action: 'withdraw', id: gap.id }))).not.toContain(
      confirm.body,
    );
  });

  it('binds each reassessment to the annotator and revision, including stale submissions and withdrawals', () => {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const { id } = community.changeProof(alice, problem, { action: 'approach', title: 'Bound', body: 'Even N' })
      .steps[0]!;
    const note = { action: 'annotate', id, start: 0, end: 4, quote: 'Even', intent: 'question', body: 'Range?' };
    community.changeProof(bob, problem, note);
    community.changeProof(bob, problem, { ...note, body: 'Sign?' });
    const notes = community.changeProof(bob, problem, { ...note, body: 'Parity?' }).steps[0]!.annotations!;
    const annotationId = notes[0]!.id;
    const second = notes[1]!.id;
    const edit = { action: 'revise', id, body: 'Even N > 2', summary: 'Range', annotationIds: [annotationId, second] };
    const version = community.changeProof(alice, problem, edit).steps[1]!;
    expect(version.previousId).toBe(id);
    expect(community.publicProof(problem, admin).steps[0]!.annotations![0]).toMatchObject({
      mine: false,
      canWithdraw: true,
    });
    const vote = { action: 'recheckAnnotation', id: version.id, annotationId, decision: 'resolved', body: 'Range OK' };
    expect(() => community.changeProof(alice, problem, vote)).toThrow(/原批注者/u);
    expect(() => community.changeProof(admin, problem, vote)).toThrow(/原批注者/u);
    expect(() => community.changeProof(bob, problem, { ...vote, id })).toThrow(/未采纳/u);
    expect(() => community.changeProof(bob, problem, { ...vote, annotationId: notes[2]!.id })).toThrow(/未采纳/u);
    expect(() => community.changeProof(bob, problem, { ...vote, body: ' ' })).toThrow();
    const first = community.changeProof(bob, problem, vote).steps[1]!.adopts!.checks![0]!;
    const replay = new WebCommunity(storage);
    expect(replay.publicProof(problem).steps[1]!.adopts!.checks).toEqual([first]);
    expect(() => replay.changeProof(bob, problem, vote)).toThrow(/已变更/u);
    const remove = { action: 'withdrawAnnotationCheck', id: version.id, annotationId, checkId: first.id };
    expect(() => replay.changeProof(alice, problem, remove)).toThrow(/无权/u);
    replay.changeProof(bob, problem, remove);
    replay.changeProof(bob, problem, vote);
    expect(() => replay.changeProof(bob, problem, remove)).toThrow(/已变更/u);
    replay.changeProof(bob, problem, { ...vote, annotationId: second, decision: 'upheld', body: 'Explain positivity' });
    const cleaned = replay.changeProof(bob, problem, { action: 'withdrawAnnotation', id, annotationId });
    expect(cleaned.steps[1]!.adopts!.checks?.map(item => item.annotationId)).toEqual([second]);
    expect(cleaned.steps[1]!.reviews).toBeUndefined();
    expect(JSON.stringify(cleaned)).not.toContain('Range OK');
    const next = replay.changeProof(alice, problem, { action: 'revise', id: version.id, body: 'N ≥ 4', summary: 'N' });
    expect(next.steps[2]).toMatchObject({ originalId: id, previousId: version.id });
    expect(next.steps[2]!.adopts).toBeUndefined();
    expect(() => replay.changeProof(bob, problem, { ...vote, annotationId: second })).toThrow(/新版/u);
    const withdrawn = replay.changeProof(alice, problem, { action: 'withdraw', id: version.id });
    expect(JSON.stringify(withdrawn)).not.toContain('Explain positivity');
    expect(withdrawn.steps[2]!.previousId).toBe(version.id);
  });

  it('only adopts live annotations in a genuine revision of their own edition and unlinks withdrawals', () => {
    const { community } = setup();
    const problem = 'goldbach';
    const root = { action: 'approach', title: 'Bound', body: 'Even N' };
    const { id } = community.changeProof(alice, problem, root).steps[0]!;
    const other = community.changeProof(alice, problem, root).steps[1]!;
    const note = { action: 'annotate', id, start: 0, end: 4, quote: 'Even', intent: 'suggestion', body: 'Set N > 2' };
    const first = community.changeProof(bob, problem, note).steps[0]!.annotations![0]!.id;
    const second = community.changeProof(bob, problem, { ...note, body: 'Define N' }).steps[0]!.annotations![1]!.id;
    const edit = { action: 'revise', id, body: 'Even integer N > 2', summary: 'Range', annotationIds: [first, second] };
    expect(() => community.changeProof(bob, problem, edit)).toThrow(/原作者/u);
    expect(() => community.changeProof(alice, problem, { ...edit, body: root.body })).toThrow(/修改/u);
    expect(() => community.changeProof(alice, problem, { ...edit, id: other.id })).toThrow(/批注/u);
    expect(() => community.changeProof(alice, problem, { ...edit, annotationIds: [first, first] })).toThrow(/批注/u);
    const version = community.changeProof(alice, problem, edit).steps[2]!;
    expect(version.adopts).toEqual({ stepId: id, annotationIds: [first, second] });
    expect(version.respondsTo).toBeUndefined();
    expect(() => community.changeProof(alice, problem, { ...edit, id: version.id, body: 'New' })).toThrow(/批注/u);
    const remove = { action: 'withdrawAnnotation', id, annotationId: first };
    expect(community.changeProof(bob, problem, remove).steps[2]!.adopts?.annotationIds).toEqual([second]);
    const withdrawn = community.changeProof(alice, problem, { action: 'withdraw', id: version.id });
    expect(withdrawn.steps[2]!.adopts).toBeUndefined();
    expect(() => community.changeProof(alice, problem, edit)).toThrow(/批注/u);
    community.changeProof(alice, problem, { ...edit, annotationIds: [second] });
    const cleaned = community.changeProof(alice, problem, { action: 'withdraw', id });
    expect(cleaned.steps[3]!.adopts).toBeUndefined();
    expect(JSON.stringify(cleaned)).not.toContain(second);
  });

  it('binds public annotations to one edition without changing proof steps, reviews or the revised text', () => {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const body = '📐 设 $N$，再取 $N$。\n\n待证。';
    const { id } = community.changeProof(alice, problem, { action: 'approach', title: 'Lemma', body }).steps[0]!;
    const start = body.lastIndexOf('$N$');
    const input = { action: 'annotate', id, start, end: start + 3, quote: '$N$', intent: 'question', body: 'Even?' };
    for (const invalid of [
      { start: -1 },
      { start: 1.5 },
      { start: 0, end: 1, quote: body[0] },
      { start: 2, end: 3, quote: ' ' },
      { start, end: body.length, quote: body.slice(start) },
      { end: body.length + 1, quote: body.slice(start) },
      { quote: '$M$' },
      { intent: 'sound' },
      { canWithdraw: true },
    ]) {
      expect(() => community.changeProof(bob, problem, { ...input, ...invalid })).toThrow();
    }
    const saved = community.changeProof(bob, problem, input);
    expect(saved.steps).toHaveLength(1);
    const note = saved.steps[0]!.annotations![0]!;
    expect(note).toMatchObject({ start, end: start + 3, author: { name: 'bob' }, canWithdraw: true });
    expect(note).not.toHaveProperty('quote');
    const replay = new WebCommunity(storage);
    expect(replay.publicProof(problem).steps[0]!.annotations![0]).toMatchObject({ canWithdraw: false });
    const remove = { action: 'withdrawAnnotation', id, annotationId: note.id };
    expect(() => replay.changeProof(alice, problem, remove)).toThrow(/无权/u);
    const revised = replay.changeProof(alice, problem, { action: 'revise', id, body: 'New $N$', summary: 'Bound' });
    expect(revised.steps[0]!.annotations).toHaveLength(1);
    expect(revised.steps[0]!.reviews).toBeUndefined();
    expect(revised.steps[1]!.annotations).toBeUndefined();
    expect(() => replay.changeProof(bob, problem, input)).toThrow(/新版/u);
    expect(replay.changeProof(bob, problem, remove).steps[0]!.annotations).toHaveLength(0);
    const latest = revised.steps[1]!.id;
    replay.changeProof(bob, problem, { ...input, id: latest, start: 4, end: 7, intent: 'suggestion' });
    const withdrawn = replay.changeProof(alice, problem, { action: 'withdraw', id: latest });
    expect(JSON.stringify(withdrawn)).not.toContain('Even?');
    expect(() => replay.changeProof(bob, problem, { ...input, id: latest })).toThrow(/撤回/u);
  });

  it('persists public proof branches by problem and keeps replies when an intermediate step is withdrawn', async () => {
    const { community, storage } = setup();
    const id = 'goldbach';
    const root = community.changeProof(alice, id, { action: 'approach', title: 'Circle method', body: 'First bound' })
      .steps[0]!;
    const reply = { action: 'reply', parentId: root.id, kind: 'gap', body: 'Uniformity?', reference: 'Lemma 2' };
    expect(() => community.changeProof(bob, 'twin-primes', reply)).toThrow(/不存在/u);
    expect(() => community.changeProof(bob, id, { ...reply, verified: true })).toThrow(/无效/u);
    expect(() => community.changeProof(bob, id, { ...reply, kind: 'solved' })).toThrow(/无效/u);
    const gap = community.changeProof(bob, id, reply).steps[1]!;
    community.changeProof(alice, id, { ...reply, kind: 'lemma', parentId: gap.id, body: 'A reduction' });
    community.changeProof(bob, id, { ...reply, kind: 'step', body: 'Alternative bound' });
    const vote = { action: 'helpful', id: gap.id, enabled: true };
    community.changeProof(alice, id, vote);
    community.changeProof(alice, id, vote);
    expect(() => community.changeProof(bob, id, vote)).toThrow(/自己/u);
    const replay = new WebCommunity(storage);
    expect(replay.publicProof(id, alice).steps[1]).toMatchObject({ helpful: 1, endorsed: true, canWithdraw: false });
    const guest = replay.publicProof(id);
    expect(guest.steps.map(step => step.parentId)).toEqual([undefined, root.id, gap.id, root.id]);
    expect(guest.steps[1]).toMatchObject({ author: { name: 'bob' }, helpful: 1, endorsed: false, mine: false });
    expect(JSON.stringify(guest)).not.toMatch(new RegExp(`supporters|${alice.key}|${bob.key}`, 'u'));
    expect(replay.publicProof('twin-primes').steps).toEqual([]);
    const withdraw = { action: 'withdraw', id: gap.id };
    expect(() => replay.changeProof(alice, id, withdraw)).toThrow(/无权/u);
    const result = replay.changeProof(bob, id, withdraw);
    expect(JSON.stringify(result.steps[1])).not.toMatch(/Uniformity|Lemma 2|bob/u);
    expect(result.steps[2]).toMatchObject({ body: 'A reduction', parentId: gap.id });
    expect(() => replay.changeProof(alice, id, { ...reply, parentId: gap.id })).toThrow(/撤回/u);
    await replay.close();
  });

  it('keeps one signed assessment per reader and step without changing the argument or its replies', async () => {
    const { community, storage } = setup();
    const id = 'goldbach';
    const root = community.changeProof(alice, id, { action: 'approach', title: 'Density', body: 'No exceptions?' })
      .steps[0]!;
    const review = { action: 'review', id: root.id, verdict: 'missing', body: 'Need a uniform bound.' };
    expect(() => community.changeProof(alice, id, review)).toThrow(/自己/u);
    expect(() => community.changeProof(bob, 'twin-primes', review)).toThrow(/不存在/u);
    for (const extra of [{ body: ' ' }, { body: 'a'.repeat(2001) }, { verdict: 'verified' }, { verified: true }]) {
      expect(() => community.changeProof(bob, id, { ...review, ...extra })).toThrow(/无效/u);
    }
    const first = community.changeProof(bob, id, review).steps[0]!;
    expect(first.reviews?.[0]).toMatchObject({ mine: true, author: { name: 'bob' }, canWithdraw: true });
    const update = { ...review, verdict: 'counterexample', body: 'Powers of two.', reference: 'Example 1' };
    community.changeProof(bob, id, update);
    const replay = new WebCommunity(storage);
    const guest = replay.publicProof(id);
    expect(guest.steps).toHaveLength(1);
    expect(guest.steps[0]).toMatchObject({ body: root.body, helpful: 0, canReview: false });
    expect(guest.steps[0]!.reviews).toHaveLength(1);
    expect(guest.steps[0]!.reviews![0]).toMatchObject({
      mine: false,
      canWithdraw: false,
      verdict: 'counterexample',
      body: update.body,
      reference: update.reference,
    });
    expect(JSON.stringify(guest)).not.toContain(bob.key);
    const remove = { action: 'withdrawReview', id: root.id, authorId: first.reviews![0]!.author.id };
    expect(() => replay.changeProof(alice, id, remove)).toThrow(/无权/u);
    expect(replay.changeProof(bob, id, remove).steps[0]!.reviews).toHaveLength(0);
    replay.changeProof(bob, id, review);
    const gap = replay.changeProof(bob, id, { action: 'reply', parentId: root.id, kind: 'gap', body: 'Why?' })
      .steps[1]!;
    expect(() => replay.changeProof(alice, id, { ...review, id: gap.id })).toThrow(/推导/u);
    const removed = replay.changeProof(alice, id, { action: 'withdraw', id: root.id });
    expect(removed.steps[0]!.reviews).toBeUndefined();
    expect(removed.steps[1]!.body).toBe('Why?');
    expect(() => replay.changeProof(bob, id, review)).toThrow(/撤回/u);
    await replay.close();
  });

  it('allows parallel independent checks and keeps submitted arguments in the proof discussion', async () => {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const root = community.changeProof(alice, problem, { action: 'approach', title: 'Bounds', body: 'Uniform?' })
      .steps[0]!;
    const request = { action: 'requestCheck', id: root.id, body: 'Which constants are effective?' };
    const check = community.changeProof(alice, problem, request).steps[0]!.check!;
    const claim = { action: 'claimCheck', id: root.id, checkId: check.id };
    const reply = { action: 'reply', kind: 'lemma', parentId: root.id, checkId: check.id, body: 'For fixed k.' };
    expect(() => community.changeProof(alice, problem, claim)).toThrow(/原作者/u);
    expect(() => community.changeProof(bob, problem, request)).toThrow(/已有复核/u);
    expect(() => community.changeProof(bob, problem, reply)).toThrow(/先认领/u);
    community.changeProof(bob, problem, claim);
    expect(community.changeProof(bob, problem, claim).steps[0]!.check?.participants).toHaveLength(1);
    community.setProfile(admin, { handle: 'reader' });
    community.changeProof(admin, problem, claim);
    const replay = new WebCommunity(storage);
    const guest = replay.publicProof(problem).steps[0]!.check!;
    expect(guest).toMatchObject({ claimed: false, canClaim: false, canClose: false });
    expect(guest.participants.map(person => person.name)).toEqual(['bob', 'reader']);
    expect(JSON.stringify(guest)).not.toContain(bob.key);
    expect(() => replay.changeProof(bob, problem, { ...reply, kind: 'gap' })).toThrow(/独立推导/u);
    const results = replay.changeProof(bob, problem, reply).steps;
    expect(results[0]!.check?.participants.map(person => person.name)).toEqual(['reader']);
    expect(results[0]!.reviews).toBeUndefined();
    expect(results[1]).toMatchObject({ checkId: check.id, parentId: root.id, author: { name: 'bob' } });
    expect(() => replay.changeProof(bob, problem, reply)).toThrow(/先认领/u);
    const close = { ...claim, action: 'closeCheck' };
    expect(() => replay.changeProof(bob, problem, close)).toThrow(/发起人/u);
    const closed = replay.changeProof(alice, problem, close);
    expect(closed.steps[0]!.check).toBeUndefined();
    expect(closed.steps[1]!.body).toBe(reply.body);
    replay.changeProof(alice, problem, request);
    expect(() => replay.changeProof(admin, problem, reply)).toThrow(/变更/u);
    await replay.close();
  });

  it('binds a check to its exact version and lets a participant leave without posting', async () => {
    const { community } = setup();
    const problem = 'goldbach';
    const root = community.changeProof(alice, problem, { action: 'approach', title: 'Index', body: 'For all n.' })
      .steps[0]!;
    const request = { action: 'requestCheck', id: root.id, body: 'Check the lower endpoint.' };
    const check = community.changeProof(alice, problem, request).steps[0]!.check!;
    const claim = { action: 'claimCheck', id: root.id, checkId: check.id };
    expect(() => community.changeProof(bob, 'twin-primes', claim)).toThrow(/不存在/u);
    community.changeProof(bob, problem, claim);
    const left = community.changeProof(bob, problem, { ...claim, action: 'leaveCheck' });
    expect(left.steps[0]!.check).toMatchObject({ claimed: false, canClaim: true, participants: [] });
    community.changeProof(bob, problem, claim);
    const edit = { action: 'revise', id: root.id, body: 'For n > 1.', summary: 'Restricted range.' };
    const revised = community.changeProof(alice, problem, edit);
    expect(revised.steps.every(step => !step.check)).toBe(true);
    expect(() => community.changeProof(bob, problem, claim)).toThrow(/新版/u);
    const gap = community.changeProof(bob, problem, { action: 'reply', parentId: root.id, kind: 'gap', body: 'n=1?' })
      .steps[2]!;
    community.changeProof(alice, problem, { ...request, id: gap.id });
    const removed = community.changeProof(bob, problem, { action: 'withdraw', id: gap.id });
    expect(removed.steps[2]!.check).toBeUndefined();
  });

  it('keeps revisions, citations and peer reviews tied to their published versions', async () => {
    const { community, storage } = setup();
    const id = 'goldbach';
    const root = community.changeProof(alice, id, {
      action: 'approach',
      title: 'Density',
      body: 'No exceptions?',
      reference: 'Original source',
    }).steps[0]!;
    const review = { action: 'review', id: root.id, verdict: 'missing', body: 'Need a local bound.' };
    community.changeProof(bob, id, review);
    community.changeProof(bob, id, { action: 'helpful', id: root.id, enabled: true });
    const edit = { action: 'revise', id: root.id, summary: 'Limit the claim.', body: 'A density bound only.' };
    expect(() => community.changeProof(bob, id, edit)).toThrow(/原作者/u);
    expect(() => community.changeProof(alice, 'twin-primes', edit)).toThrow(/不存在/u);
    for (const extra of [{ summary: ' ' }, { summary: 'x'.repeat(401) }, { originalId: root.id }, { verified: true }]) {
      expect(() => community.changeProof(alice, id, { ...edit, ...extra })).toThrow(/无效/u);
    }
    expect(() => community.changeProof(alice, id, { ...edit, body: ` ${root.body} ` })).toThrow(/正文/u);
    const second = community.changeProof(alice, id, edit).steps[1]!;
    expect(second).toMatchObject({ originalId: root.id, changeSummary: edit.summary, helpful: 0, title: root.title });
    expect(second.reviews).toBeUndefined();
    expect(second.reference).toBeUndefined();
    expect(() => community.changeProof(alice, id, edit)).toThrow(/新版/u);
    expect(() => community.changeProof(bob, id, review)).toThrow(/新版/u);
    const replay = new WebCommunity(storage);
    const first = replay.publicProof(id, bob).steps[0]!;
    expect(first).toMatchObject({ supersededBy: second.id, canReview: false, helpful: 1, reference: root.reference });
    expect(first.reviews?.[0]?.body).toBe(review.body);
    replay.changeProof(bob, id, { ...review, id: second.id, verdict: 'sound', body: 'Agreed.' });
    const third = replay.changeProof(alice, id, { ...edit, id: second.id, body: 'Density zero.' }).steps[2]!;
    expect(third.originalId).toBe(root.id);
    replay.changeProof(alice, id, { action: 'withdraw', id: third.id });
    const restored = replay.publicProof(id, bob).steps;
    expect(restored[2]!.changeSummary).toBeUndefined();
    expect(restored[1]!.supersededBy).toBeUndefined();
    expect(restored[1]!.canReview).toBe(true);
    expect(restored[1]!.reviews?.[0]?.verdict).toBe('sound');
    const gap = replay.changeProof(bob, id, { action: 'reply', kind: 'gap', parentId: second.id, body: 'Why?' })
      .steps[3]!;
    expect(() => replay.changeProof(bob, id, { ...edit, id: gap.id })).toThrow(/只能修订/u);
    await replay.close();
  });

  it('pins premises to a published argument and prevents circular revisions across branches', async () => {
    const { community, storage } = setup();
    const problem = 'goldbach';
    const claim = { action: 'approach', title: 'Counting', body: 'Count exceptions.' };
    const first = community.changeProof(alice, problem, claim).steps[0]!;
    const next = { ...claim, title: 'Reduction', dependsOn: [first.id] };
    const second = community.changeProof(bob, problem, next).steps[1]!;
    const reply = { action: 'reply', parentId: second.id, kind: 'lemma', body: 'A bound.' };
    const third = community.changeProof(alice, problem, { ...reply, dependsOn: [second.id] }).steps[2]!;
    const edit = { action: 'revise', id: first.id, summary: 'Updated bound.', body: 'A sharper count.' };
    for (const source of [first, second, third]) {
      expect(() => community.changeProof(alice, problem, { ...edit, dependsOn: [source.id] })).toThrow(/自身/u);
    }
    expect(() => community.changeProof(alice, 'twin-primes', next)).toThrow(/前提/u);
    expect(() => community.changeProof(alice, problem, { ...next, dependsOn: [first.id, first.id] })).toThrow(/重复/u);
    expect(() => community.changeProof(alice, problem, { ...next, dependsOn: Array(13).fill(first.id) })).toThrow(
      /无效/u,
    );
    const gap = { ...reply, kind: 'gap' };
    expect(() => community.changeProof(bob, problem, { ...gap, dependsOn: [first.id] })).toThrow(/缺口/u);
    const question = community.changeProof(bob, problem, gap).steps[3]!;
    expect(() => community.changeProof(bob, problem, { ...next, dependsOn: [question.id] })).toThrow(/前提/u);
    const revision = community.changeProof(alice, problem, edit).steps[4]!;
    expect(() => community.changeProof(bob, problem, next)).toThrow(/最新/u);
    const updated = community.changeProof(bob, problem, {
      ...edit,
      id: second.id,
      body: second.body,
      dependsOn: [revision.id],
    }).steps[5]!;
    expect(updated.dependsOn).toEqual([revision.id]);
    community.changeProof(alice, problem, { action: 'withdraw', id: first.id });
    const replay = new WebCommunity(storage);
    const saved = replay.publicProof(problem).steps;
    expect(saved[0]!.body).toBe('');
    expect(saved[1]!.dependsOn).toEqual([first.id]);
    expect(saved[2]!.dependsOn).toEqual([second.id]);
    expect(() => replay.changeProof(bob, problem, next)).toThrow(/前提/u);
    await replay.close();
  });

  it('merges reading across devices without marking a later review edit or reviving an unfollowed route', async () => {
    const { community, storage } = setup();
    const reader = { ...admin, account: true };
    const problem = 'goldbach';
    const root = community.changeProof(alice, problem, { action: 'approach', title: 'Sieve', body: 'Bound' }).steps[0]!;
    const first = `${root.id}@${root.createdAt}`;
    const follow = { action: 'followRoutes', ids: [root.id], seen: [first, 'unknown'] };
    const review = { action: 'review', id: root.id, verdict: 'missing', body: 'Check the major arcs.' };
    const initial = community.changeProof(bob, problem, review).steps[0]!.reviews![0]!;
    const oldStamp = `${root.id}:${initial.author.id}@${initial.createdAt}`;
    expect(community.changeProof(reader, problem, follow).reading).toEqual({ [root.id]: [first] });
    const other = new WebCommunity(storage, undefined, { now: () => clock + 1000 });
    expect(other.publicProof(problem, reader).reading).toEqual({ [root.id]: [first] });
    const edit = other.changeProof(bob, problem, { ...review, body: 'Check uniformity.' }).steps[0]!.reviews![0]!;
    const latest = `${root.id}:${edit.author.id}@${edit.createdAt}`;
    const revised = other.changeProof(alice, problem, {
      action: 'revise',
      id: root.id,
      summary: 'Limit the claim',
      body: 'Conditional bound',
    }).steps[1]!;
    const revision = `${revised.id}@${revised.createdAt}`;
    const read = (stamp: string) => ({ action: 'markRead', seen: [stamp] });
    expect(community.changeProof(reader, problem, read(oldStamp)).reading).toEqual({ [root.id]: [first] });
    other.changeProof(reader, problem, read(revision));
    community.changeProof(reader, problem, read(latest));
    expect(other.publicProof(problem, reader).reading).toEqual({ [root.id]: [first, latest, revision] });
    expect(other.publicProof('twin-primes', reader).reading).toEqual({});
    expect(other.publicProof(problem, { ...bob, account: true }).reading).toEqual({});
    expect(() => other.changeProof(reader, problem, { ...follow, ids: [revised.id] })).toThrow(/路线/u);
    other.changeProof(reader, problem, { action: 'unfollowRoute', id: root.id });
    expect(community.changeProof(reader, problem, read(revision)).reading).toEqual({});
    await other.close();
    await community.close();
  });

  it('summarizes only followed routes and keeps challenges to current arguments after reading', async () => {
    const { community } = setup();
    const author = { ...alice, account: true };
    const start = (problem: string) => {
      const action = { action: 'approach', title: 'Sieve', body: 'Bound' };
      const root = community.changeProof(author, problem, action).steps[0]!;
      community.changeProof(author, problem, {
        action: 'followRoutes',
        ids: [root.id],
        seen: [`${root.id}@${root.createdAt}`],
      });
      return root.id;
    };
    const id = start('goldbach');
    const twin = start('twin-primes');
    community.changeProof(bob, 'goldbach', { action: 'approach', title: 'Unfollowed', body: 'Other' });
    const review = { action: 'review', id, verdict: 'missing', body: 'Uniformity?' };
    const initial = community.changeProof(bob, 'goldbach', review).steps[0]!.reviews![0]!;
    const inbox = () => community.researchInbox(author);
    expect(inbox()).toHaveLength(2);
    expect(inbox()).toContainEqual(expect.objectContaining({ problemId: 'twin-primes', unread: 0, objections: [] }));
    expect(community.researchInbox({ ...bob, account: true })).toEqual([]);
    const goldbach = () => inbox().find(route => route.problemId === 'goldbach')!;
    expect(goldbach()).toMatchObject({ unread: 1, latestUnread: { kind: 'missing' } });
    community.changeProof(author, 'goldbach', {
      action: 'markRead',
      seen: [`${id}:${initial.author.id}@${initial.createdAt}`],
    });
    expect(goldbach()).toMatchObject({ unread: 0, objections: [{ stepId: id, kind: 'missing' }] });
    const version = community
      .changeProof(author, 'goldbach', {
        action: 'revise',
        id,
        summary: 'Specify the interval',
        body: 'Conditional bound',
      })
      .steps.at(-1)!;
    expect(goldbach()).toMatchObject({ rootId: id, unread: 1, objections: [], latest: { kind: 'revision' } });
    community.changeProof(bob, 'goldbach', { ...review, id: version.id, verdict: 'counterexample' });
    expect(goldbach().objections).toMatchObject([{ stepId: version.id, number: 3, kind: 'challenge' }]);
    community.changeProof(bob, 'goldbach', { ...review, id: version.id, verdict: 'sound' });
    expect(goldbach().objections).toEqual([]);
    community.changeProof(author, 'twin-primes', { action: 'withdraw', id: twin });
    expect(inbox()).toHaveLength(1);
    community.changeProof(author, 'goldbach', { action: 'unfollowRoute', id });
    expect(inbox()).toEqual([]);
    await community.close();
  });

  it('routes selected objections to their original reviewers and records decisions only on the revised step', async () => {
    const { community, storage } = setup();
    const author = { ...alice, account: true };
    const reviewer = { ...bob, account: true };
    const other = { ...admin, account: true };
    community.setProfile(other, { handle: 'other' });
    const post = (actor: typeof alice, action: unknown) =>
      community.changeProof(actor, 'goldbach', action).steps.at(-1)!;
    const { id } = post(author, { action: 'approach', title: 'Exception count', body: 'Finitely many.' });
    for (const person of [author, reviewer, other]) post(person, { action: 'followRoutes', ids: [id], seen: [] });
    const question = { action: 'review', id, verdict: 'missing', body: 'Why finite?' };
    const initial = post(reviewer, question).reviews![0]!;
    const edit = { action: 'revise', id, summary: 'Weaken claim.', body: 'Density zero.' };
    const old = { authorId: initial.author.id, after: initial.reviewId };
    const changed = post(reviewer, { ...question, body: 'Need a local estimate.' }).reviews![0]!;
    const first = { ...old, after: changed.reviewId };
    const second = post(other, { ...question, verdict: 'counterexample', body: 'Powers of two.' }).reviews![1]!;
    const ref = { authorId: second.author.id, after: second.reviewId };
    for (const objections of [[old], [first, first], [{ ...ref, after: first.after }]]) {
      expect(() => post(author, { ...edit, objections })).toThrow(/质疑/u);
    }
    const revised = post(author, { ...edit, objections: [first, ref] });
    const queue = (person: typeof author) => community.researchInbox(person)[0]!.objections;
    expect(queue(author)).toEqual([]);
    expect(queue(reviewer)).toMatchObject([{ kind: 'revision', reviewerId: first.authorId, stepId: revised.id }]);
    expect(queue(other)).toMatchObject([{ kind: 'revision', reviewerId: ref.authorId, stepId: revised.id }]);
    const decision = { action: 'recheckRevision', id: revised.id, ...first, outcome: 'resolved', body: 'Agreed.' };
    expect(() => post(author, decision)).toThrow(/自己/u);
    expect(() => post(other, decision)).toThrow(/评议人/u);
    expect(() => post(reviewer, { ...decision, after: old.after })).toThrow(/进度/u);
    const resolved = post(reviewer, decision).reviews![0]!;
    expect(resolved.verdict).toBe('resolved');
    expect(queue(reviewer)).toEqual([]);
    expect(queue(other)).toHaveLength(1);
    expect(() => post(reviewer, decision)).toThrow(/进度/u);
    expect(() => post(reviewer, { ...question, id: revised.id })).toThrow(/改写/u);
    expect(() => post(reviewer, { ...question, verdict: 'resolved', id: revised.id })).toThrow(/无效/u);
    const maintain = { ...decision, ...ref, outcome: 'upheld', body: 'Still no uniform bound.' };
    const upheld = post(other, maintain).reviews![1]!;
    expect(upheld.verdict).toBe('counterexample');
    expect(queue(author)).toMatchObject([{ kind: 'upheld', reviewerId: ref.authorId, stepId: revised.id }]);
    const next = { ...edit, id: revised.id, body: 'Conditional on uniformity.' };
    const closed = { authorId: first.authorId, after: resolved.reviewId };
    expect(() => post(author, { ...next, objections: [closed] })).toThrow(/质疑/u);
    const latest = post(author, { ...next, objections: [{ ...ref, after: upheld.reviewId }] });
    expect(latest.originalId).toBe(id);
    expect(latest.respondsTo?.stepId).toBe(revised.id);
    expect(queue(other)).toMatchObject([{ kind: 'revision', stepId: latest.id }]);
    expect(() => post(other, maintain)).toThrow(/新版/u);
    post(author, { action: 'withdraw', id: latest.id });
    expect(queue(author)).toMatchObject([{ kind: 'upheld', stepId: revised.id }]);
    const restored = new WebCommunity(storage);
    const history = restored.publicProof('goldbach').steps;
    expect(history[0]!.reviews!.map(review => review.verdict)).toEqual(['missing', 'counterexample']);
    expect(history[1]!.reviews!.map(review => review.verdict)).toEqual(['resolved', 'counterexample']);
    await restored.close();
    await community.close();
  });

  it('drops a pending revision request if the source objection is withdrawn', async () => {
    const { community } = setup();
    const reader = { ...bob, account: true };
    const post = (actor: typeof alice, action: unknown) =>
      community.changeProof(actor, 'goldbach', action).steps.at(-1)!;
    const { id } = post(alice, { action: 'approach', title: 'Sieve', body: 'All moduli.' });
    post(reader, { action: 'followRoutes', ids: [id], seen: [] });
    const review = { action: 'review', id, body: 'Check the domain.', verdict: 'sound' };
    const support = post(reader, review).reviews![0]!;
    const edit = { action: 'revise', id, summary: 'Restrict domain.', body: 'Odd moduli.' };
    const authorId = support.author.id;
    expect(() => post(alice, { ...edit, objections: [{ authorId, after: support.reviewId }] })).toThrow(/质疑/u);
    const missing = post(reader, { ...review, verdict: 'missing' }).reviews![0]!;
    const ref = { authorId, after: missing.reviewId };
    const revised = post(alice, { ...edit, objections: [ref] });
    expect(community.researchInbox(reader)[0]!.objections).toHaveLength(1);
    expect(post(reader, { action: 'withdrawReview', id, authorId }).respondsTo).toBeUndefined();
    expect(community.researchInbox(reader)[0]!.objections).toEqual([]);
    const decision = { action: 'recheckRevision', id: revised.id, ...ref, outcome: 'resolved', body: 'Agreed.' };
    expect(() => post(reader, decision)).toThrow(/进度/u);
    await community.close();
  });

  it('passes a versioned objection between the two signers without closing other reviews', async () => {
    const { community, storage } = setup();
    const author = { ...alice, account: true };
    const reviewer = { ...bob, account: true };
    const problem = 'goldbach';
    const post = (actor: typeof alice, action: unknown) => community.changeProof(actor, problem, action).steps[0]!;
    const { id } = post(author, { action: 'approach', title: 'Sieve', body: 'Uniform bound' });
    for (const person of [author, reviewer]) post(person, { action: 'followRoutes', ids: [id], seen: [] });
    const challenge = { action: 'review', id, verdict: 'missing', body: 'Uniform in which parameter?' };
    const initial = post(reviewer, challenge).reviews![0]!;
    const exchange = {
      action: 'reviewExchange',
      id,
      authorId: initial.author.id,
      after: initial.reviewId,
      outcome: 'response',
      body: 'Uniform in the modulus.',
    };
    expect(() => post(bob, exchange)).toThrow(/评议人/u);
    expect(() => post(author, { ...exchange, body: ' ' })).toThrow(/无效/u);
    expect(() => post(reviewer, { ...exchange, outcome: 'resolved' })).toThrow(/进度/u);
    const edit = post(reviewer, { ...challenge, body: 'Which moduli?' }).reviews![0]!;
    expect(() => post(author, exchange)).toThrow(/进度/u);
    community.setProfile(admin, { handle: 'other' });
    post(admin, { ...challenge, verdict: 'counterexample', body: 'Consider even moduli.' });
    const queue = (person: typeof author) => community.researchInbox(person)[0]!.objections.map(entry => entry.kind);
    expect(queue(author)).toEqual(['missing', 'challenge']);
    const answer = { ...exchange, after: edit.reviewId };
    const response = post(author, answer).reviews![0]!.exchange![0]!;
    expect(queue(author)).toEqual(['challenge']);
    expect(queue(reviewer)).toEqual(['response']);
    expect(() => post(author, answer)).toThrow(/进度/u);
    expect(() => post(reviewer, challenge)).toThrow(/改写/u);
    const maintain = { ...exchange, after: response.id, outcome: 'upheld', body: 'The modulus can grow.' };
    expect(() => post(admin, maintain)).toThrow(/评议人/u);
    expect(() => post(author, maintain)).toThrow(/评议人/u);
    const upheld = post(reviewer, maintain).reviews![0]!.exchange!.at(-1)!;
    expect(queue(author)).toEqual(['upheld', 'challenge']);
    expect(queue(reviewer)).toEqual([]);
    const clarification = post(author, { ...answer, after: upheld.id, body: 'Only fixed moduli.' });
    const next = clarification.reviews![0]!.exchange!.at(-1)!;
    const resolve = { ...maintain, outcome: 'resolved', body: 'Agreed for fixed moduli.', after: next.id };
    expect(() => post(reviewer, maintain)).toThrow(/进度/u);
    const resolved = post(reviewer, resolve).reviews![0]!.exchange!.at(-1)!;
    expect(() => post(author, { ...answer, after: resolved.id })).toThrow(/进度/u);
    expect(queue(author)).toEqual(['challenge']);
    expect(queue(reviewer)).toEqual([]);
    post(author, { action: 'revise', id, summary: 'Restrict range', body: 'Fixed moduli only' });
    expect(queue(author)).toEqual([]);
    expect(() => post(author, answer)).toThrow(/新版/u);
    const restored = new WebCommunity(storage);
    const steps = restored.publicProof(problem).steps;
    expect(steps[0]!.reviews![0]!.exchange!.map(entry => entry.outcome)).toEqual([
      'response',
      'upheld',
      'response',
      'resolved',
    ]);
    expect(steps[1]!.reviews).toBeUndefined();
    await restored.close();
    await community.close();
  });

  it('limits private reading data to signed-in browsers and keeps guest proof reading public', async () => {
    const { community } = setup();
    const request = {
      method: 'GET',
      path: '/api/community/research/goldbach/proof',
      writable: true,
      body: async () => ({ action: 'markRead', seen: [] }),
    };
    const account = { ...alice, account: true };
    const send = (options: Partial<Parameters<typeof handleCommunityRequest>[1]>) =>
      handleCommunityRequest(community, { ...request, ...options });
    expect((await send({ actor: account })).body).toHaveProperty('reading', {});
    const path = '/api/community/research/inbox';
    expect(await send({ actor: account, path, writable: false })).toEqual({ status: 200, body: [] });
    for (const options of [{}, { actor: alice }, { actor: account, viaToken: true }]) {
      expect((await send(options)).body).not.toHaveProperty('reading');
      await expect(send({ ...options, path })).rejects.toMatchObject({ status: options.viaToken ? 403 : 401 });
      await expect(send({ ...options, method: 'POST' })).rejects.toMatchObject({
        status: options.viaToken ? 403 : 401,
      });
    }
    await expect(send({ method: 'POST', actor: account, writable: false })).rejects.toMatchObject({ status: 503 });
    await community.close();
  });

  it('allows guest reading but restricts public proof writing to browser accounts with a public name', async () => {
    const { community } = setup();
    const request = {
      path: '/api/community/research/goldbach/proof',
      method: 'POST',
      writable: true,
      body: async () => ({ action: 'approach', title: 'Sieve', body: 'A bound' }),
    };
    const send = (options: Partial<Parameters<typeof handleCommunityRequest>[1]>) =>
      handleCommunityRequest(community, { ...request, ...options });
    await expect(send({})).rejects.toMatchObject({ status: 401 });
    await expect(send({ actor: alice, viaToken: true })).rejects.toMatchObject({ status: 403 });
    await expect(send({ actor: admin })).rejects.toMatchObject({ status: 409 });
    await expect(send({ actor: alice, writable: false })).rejects.toMatchObject({ status: 503 });
    await expect(send({ actor: alice })).resolves.toMatchObject({ body: { handle: 'alice' } });
    await expect(send({ method: 'GET' })).resolves.toMatchObject({
      body: { steps: [{ title: 'Sieve', mine: false }] },
    });
  });

  it('keeps research questions in their group and preserves signed contributions without a reference proof', async () => {
    const { community, storage, runner, calls } = setup();
    const { id } = community.createGroup(alice, { name: 'Number theory', research: true });
    const question = {
      action: 'question',
      title: 'Private conjecture',
      body: 'For $p$ prime, ...',
      reference: 'Draft 1',
    };
    const saved = community.changeGroup(alice, id, question);
    if (!('questionId' in saved) || !saved.questionId) throw new Error('Missing question');
    const thread = saved.questionId;
    const route = {
      method: 'GET',
      path: `/api/community/groups/${id}/questions/${thread}`,
      actor: bob,
      writable: false,
      body: async () => ({}),
    };
    const note = { action: 'note', questionId: thread, kind: 'lemma', body: 'Private lemma' };
    community.changeGroup(alice, id, { action: 'invite', handle: 'bob' });
    expect(community.notifications(bob).items[0]).toMatchObject({ kind: 'group', research: true });
    await expect(handleCommunityRequest(community, route)).rejects.toMatchObject({ status: 404 });
    expect(() => community.changeGroup(bob, id, note)).toThrow(/未找到/u);
    community.changeGroup(bob, id, { action: 'respond', accept: true });
    await expect(handleCommunityRequest(community, { ...route, viaToken: true })).rejects.toMatchObject({
      status: 403,
    });
    await expect(handleCommunityRequest(community, { ...route, actor: admin })).rejects.toMatchObject({ status: 404 });
    community.changeGroup(bob, id, note);
    community.changeGroup(alice, id, { ...note, kind: 'gap', body: 'This covers only odd primes.' });
    community.setProfile(bob, { handle: 'robert' });
    const resumed = new WebCommunity(storage, runner, { now: () => clock });
    const detail = (await handleCommunityRequest(resumed, route)).body;
    expect(detail).toMatchObject({
      question: {
        title: question.title,
        body: question.body,
        reference: 'Draft 1',
        author: { name: 'alice' },
        notes: [
          { kind: 'lemma', author: { name: 'bob' }, body: note.body },
          { kind: 'gap', author: { name: 'alice' } },
        ],
      },
    });
    expect(JSON.stringify(detail)).not.toContain(bob.key);
    expect(resumed.studyGroup(alice, id).questions).toMatchObject([{ id: thread, count: 2 }]);
    expect(
      JSON.stringify([resumed.home(), resumed.practice(), resumed.notifications(bob), resumed.studyGroups(bob)]),
    ).not.toMatch(/Private conjecture|Private lemma/u);
    resumed.changeGroup(bob, id, { action: 'leave' });
    await expect(handleCommunityRequest(resumed, route)).rejects.toMatchObject({ status: 404 });
    expect(() => resumed.changeGroup(bob, id, note)).toThrow(/未找到/u);
    expect(calls).toHaveLength(0);
  });

  it('separates research records from practice groups and rejects unreviewed verification labels', () => {
    const { community } = setup();
    const research = community.createGroup(alice, { name: 'First', research: true });
    const other = community.createGroup(alice, { name: 'Second', research: true });
    const practice = community.createGroup(alice, { name: 'Practice' });
    const input = { action: 'question', title: 'Test', body: 'Hypothesis' };
    for (const extra of [{ body: ' ' }, { verified: true }, { author: 'bob' }, { reference: 'a'.repeat(1001) }])
      expect(() => community.changeGroup(alice, research.id, { ...input, ...extra })).toThrow(/无效/u);
    expect(() => community.changeGroup(alice, practice.id, input)).toThrow(/未找到/u);
    expect(() => community.changeGroup(alice, research.id, { action: 'sharing', enabled: true })).toThrow(/无效/u);
    community.changeGroup(alice, research.id, input);
    const thread = community.studyGroup(alice, research.id).questions![0]!.id;
    const note = { action: 'note', questionId: thread, kind: 'approach', body: 'Construction' };
    expect(() => community.studyGroup(alice, other.id, thread)).toThrow(/未找到/u);
    expect(() => community.changeGroup(alice, other.id, note)).toThrow(/未找到/u);
    expect(() => community.changeGroup(alice, research.id, { ...note, kind: 'verified' })).toThrow(/无效/u);
    expect(community.studyGroup(alice, research.id, thread).question?.notes).toEqual([]);
  });

  it('counts distinct current list solves only after opt-in and removes a withdrawn problem', async () => {
    const { community } = setup();
    const { id } = community.createGroup(alice, { name: 'Study' });
    community.changeGroup(alice, id, { action: 'invite', handle: 'bob' });
    community.changeGroup(bob, id, { action: 'respond', accept: true });
    const task = await contribute(community);
    const sheet = { action: 'sheet', title: 'Cubes modulo six', problems: [{ id: task.taskId, digest: task.digest }] };
    expect(() =>
      community.changeGroup(alice, id, { ...sheet, problems: [...sheet.problems, ...sheet.problems] }),
    ).toThrow(/重复/u);
    community.changeGroup(alice, id, sheet);
    community.changeGroup(alice, id, { ...sheet, title: 'Review' });
    community.submitPractice(bob, task);
    await community.settled();
    expect(community.studyGroup(alice, id)).toMatchObject({ total: 1, board: [] });
    community.changeGroup(bob, id, { action: 'sharing', enabled: true });
    expect(community.studyGroup(alice, id).board).toMatchObject([{ rank: 1, solved: 1, name: 'bob' }]);
    community.moderate(alice, task.taskId, 'withdraw', {});
    expect(community.studyGroup(bob, id)).toMatchObject({ total: 0, board: [{ solved: 0 }] });
    community.changeGroup(bob, id, { action: 'sharing', enabled: false });
    expect(community.studyGroup(alice, id).board).toEqual([]);
  });

  it('shares team solves and wrong attempts, not private submissions, and revokes match access on exit', async () => {
    const { community, storage, runner } = setup();
    const peer = { key: 'd'.repeat(64) };
    community.setProfile(peer, { handle: 'peer' });
    community.setProfile(admin, { handle: 'host' });
    const group = community.createGroup(admin, { name: 'Training' });
    for (const player of [alice, bob, peer]) {
      community.changeGroup(admin, group.id, { action: 'invite', handle: community.practice(player).handle });
      community.changeGroup(player, group.id, { action: 'respond', accept: true });
    }
    const problem = community.practice().problems[0]!;
    community.changeGroup(admin, group.id, {
      action: 'sheet',
      title: 'List',
      problems: [{ id: problem.id, digest: problem.digest }],
    });
    const detail = community.studyGroup(admin, group.id);
    const players = detail.members.filter(member => !member.owner).map(member => member.id);
    const match = {
      action: 'match',
      sheetId: detail.sheets[0]!.id,
      title: 'Teams',
      startsAt: new Date(clock + 60000).toISOString(),
      minutes: 15,
      acknowledged: true,
      A: players.slice(0, 2),
      B: players.slice(2),
    };
    expect(() => community.changeGroup(admin, group.id, { ...match, B: [players[0]] })).toThrow(/两队/u);
    const { id } = community.changeGroup(admin, group.id, match);
    expect(() => community.contest(id)).toThrow(/未受邀/u);
    expect(community.contest(id, bob)).toMatchObject({ team: { side: 'A' }, problems: [], rated: false });
    clock += 60000;
    const task = { taskId: problem.id, digest: problem.digest, proof: 'trivial' };
    community.submitContest(alice, id, { ...task, proof: 'simp' });
    await community.settled();
    clock += 120000;
    community.submitContest(bob, id, task);
    await community.settled();
    expect(community.contest(id, alice)).toMatchObject({
      problems: [{ solved: true }],
      attempts: [{ status: 'rejected' }],
    });
    community.submitContest(alice, id, task);
    community.submitContest(peer, id, task);
    await community.settled();
    clock += 900000;
    const replay = new WebCommunity(storage, runner, { now: () => clock });
    expect(replay.contest(id, bob)).toMatchObject({
      standings: [
        { name: 'B', rank: 1, penalty: 2 },
        { name: 'A', mine: true, rank: 2, penalty: 22, solved: 1 },
      ],
      statistics: [{ participants: 2, solved: 2, attempts: 4 }],
    });
    expect(replay.ratings().players).toEqual([]);
    expect(replay.practice(bob).attempts).toEqual([]);
    replay.changeGroup(bob, group.id, { action: 'leave' });
    expect(() => replay.contest(id, bob)).toThrow(/未受邀/u);
    expect(replay.listContests(bob, true).contests).toEqual([]);
    expect(replay.notifications(bob).items).toEqual([]);
  });

  function hostedInputFor(service: WebCommunity) {
    const { id, digest } = service.practice().problems[0]!;
    return {
      title: 'Algebra practice',
      startsAt: new Date(clock + 60000).toISOString(),
      minutes: 15,
      visibility: 'private',
      invitees: ['Bob'],
      problems: [{ id, digest }],
      acknowledged: true,
    };
  }

  it('restricts hosted contests to the host and invited identities across renames and restarts', async () => {
    const { community, storage, runner } = setup();
    const input = hostedInputFor(community);
    const create = {
      method: 'POST',
      path: '/api/community/hosted-contests',
      writable: true,
      actor: alice,
      body: async () => input,
    };
    for (const [override, status] of [
      [{ actor: undefined }, 401],
      [{ viaToken: true }, 403],
      [{ writable: false }, 503],
    ] as const)
      await expect(handleCommunityRequest(community, { ...create, ...override })).rejects.toMatchObject({ status });
    const response = await handleCommunityRequest(community, create);
    expect(response.status).toBe(201);
    const { id } = response.body as { id: string };
    expect(id).toMatch(/^H[a-f0-9]{16}$/u);
    community.setProfile(bob, { handle: 'renamed' });
    community.setProfile(admin, { handle: 'bob' });
    const service = new WebCommunity(storage, runner, { now: () => clock });
    const read = { ...create, method: 'GET', path: `/api/community/contests/${id}`, actor: bob };
    expect(service.contest(id, alice)).toMatchObject({ organizer: true, invitees: ['renamed'], problems: [] });
    const guest = (await handleCommunityRequest(service, read)).body;
    expect(guest).toMatchObject({
      hosted: { host: 'alice', visibility: 'private', mine: false },
      problems: [],
      rated: false,
    });
    expect(JSON.stringify(guest)).not.toMatch(/invitees|renamed|P033|[abc]{64}/u);
    for (const denied of [{ actor: undefined }, { actor: admin }, { viaToken: true }]) {
      await expect(handleCommunityRequest(service, { ...read, ...denied })).rejects.toMatchObject({ status: 404 });
      expect((await handleCommunityRequest(service, { ...read, path: create.path, ...denied })).body).toEqual({
        contests: [],
      });
    }
    expect(service.listContests(bob, true).contests).toHaveLength(1);
    expect(service.listContests(bob).contests).toEqual([]);
    expect(service.home().contests).toEqual([]);
    expect(() => service.submitContest(admin, id, {})).toThrow(/未受邀/u);
  });

  it('keeps registrations and invitation reads across restarts and rejects stale or unauthorized schedule changes', async () => {
    const { community, storage, runner } = setup();
    const input = hostedInputFor(community);
    const { id } = community.scheduleHosted(alice, input);
    const notice = community.notifications(bob).items[0]!;
    expect(notice).toMatchObject({ kind: 'contest', contestId: id, action: 'invited', author: 'alice', read: false });
    expect(community.notifications(admin).items).toEqual([]);
    expect(community.notifications(bob, [notice.id]).unread).toBe(0);
    const register = { action: 'register', registered: true, revision: 1 };
    const path = `/api/community/hosted-contests/${id}`;
    const request = { method: 'POST', path, actor: bob, writable: true, body: async () => register };
    for (const [override, status] of [
      [{ actor: undefined }, 401],
      [{ actor: admin }, 404],
      [{ actor: alice }, 403],
      [{ viaToken: true }, 403],
      [{ writable: false }, 503],
    ] as const)
      await expect(handleCommunityRequest(community, { ...request, ...override })).rejects.toMatchObject({ status });
    await handleCommunityRequest(community, request);
    await handleCommunityRequest(community, request);
    const replay = new WebCommunity(storage, runner, { now: () => clock });
    expect(replay.notifications(bob).unread).toBe(0);
    expect(replay.contest(id, alice).registrants).toEqual(['bob']);
    expect(replay.contest(id, bob)).not.toHaveProperty('registrants');
    expect(replay.contest(id, bob).hosted).toMatchObject({ registered: true, registrationCount: 1 });
    const edit = {
      action: 'edit',
      revision: 1,
      title: 'Revised',
      startsAt: new Date(clock + 120000).toISOString(),
      minutes: 90,
    };
    expect(() => replay.changeHosted(bob, id, edit)).toThrow(/主办人/u);
    expect(() => replay.changeHosted(alice, id, { ...edit, rated: true })).toThrow();
    expect(replay.changeHosted(alice, id, edit)).toMatchObject({
      title: 'Revised',
      endsAt: new Date(clock + 92 * 60000).toISOString(),
      hosted: { revision: 2, registrationCount: 1 },
    });
    expect(() => replay.changeHosted(alice, id, edit)).toThrow(/赛程已更新/u);
    expect(() => replay.changeHosted(bob, id, register)).toThrow(/赛程已更新/u);
    expect(replay.notifications(bob)).toMatchObject({ unread: 1, items: [{ action: 'changed', title: 'Revised' }] });
    replay.changeHosted(bob, id, { ...register, registered: false, revision: 2 });
    expect(replay.contest(id, alice).registrants).toEqual([]);
    const cancel = { action: 'cancel', revision: 2, confirmed: true };
    expect(() => replay.changeHosted(alice, id, { ...cancel, confirmed: false })).toThrow();
    replay.changeHosted(alice, id, cancel);
    expect(replay.notifications(bob).items).toMatchObject([{ action: 'cancelled' }]);
    clock += 180000;
    const restarted = new WebCommunity(storage, runner, { now: () => clock });
    expect(restarted.contest(id, bob)).toMatchObject({ hosted: { cancelled: true }, problems: [], standings: [] });
    expect(restarted.contest(id, bob).statistics).toBeUndefined();
    expect(() => restarted.submitContest(bob, id, {})).toThrow(/已取消/u);
    expect(() => restarted.changeHosted(alice, id, edit)).toThrow(/已取消/u);
  });

  it('notifies registered public entrants only about subsequent changes and closes management at kickoff', () => {
    const { community } = setup();
    const input = { ...hostedInputFor(community), visibility: 'public', invitees: [] };
    const { id } = community.scheduleHosted(alice, input);
    const edit = { action: 'edit', revision: 1, title: 'Open', startsAt: input.startsAt, minutes: 60 };
    community.changeHosted(alice, id, edit);
    const register = { action: 'register', revision: 2, registered: true };
    community.changeHosted(bob, id, register);
    expect(community.notifications(bob).items).toEqual([]);
    expect(community.contest(id)).not.toHaveProperty('registrants');
    community.changeHosted(alice, id, { ...edit, revision: 2, title: 'Start soon' });
    expect(community.notifications(bob).items).toMatchObject([{ action: 'changed' }]);
    expect(community.notifications(admin).items).toEqual([]);
    clock += 60000;
    expect(() => community.changeHosted(alice, id, { ...edit, revision: 3 })).toThrow(/开赛/u);
    expect(() => community.changeHosted(bob, id, { ...register, revision: 3, registered: false })).toThrow(/开赛/u);
    expect(community.contest(id).statistics).toBeUndefined();
  });

  it('scores hosted submissions only inside their round and keeps the official series independent', async () => {
    const { community, storage, runner } = setup();
    const input = hostedInputFor(community);
    const { id } = community.scheduleHosted(alice, input);
    const other = community.scheduleHosted(alice, { ...input, visibility: 'public', invitees: [] });
    expect(community.listContests(undefined, true).contests.map(row => row.id)).toEqual([other.id]);
    const task = { taskId: 'P033', digest: input.problems[0]!.digest, proof: 'trivial' };
    expect(() => community.submitContest(bob, id, task)).toThrow(/比赛时间/u);
    clock += 60000;
    expect(community.contest(id, bob).problems[0]).toMatchObject({
      id: 'P033',
      solved: false,
      hint: { zh: '', en: '' },
    });
    expect(() => community.submitContest(alice, id, task)).toThrow(/主办人/u);
    expect(() => community.submitContest(bob, id, { ...task, taskId: 'P034' })).toThrow(/不存在/u);
    community.submitContest(bob, id, { ...task, proof: 'simp' });
    await community.settled();
    clock += 120000;
    const result = await handleCommunityRequest(community, {
      method: 'POST',
      path: `/api/community/contests/${id}/submissions`,
      actor: bob,
      writable: true,
      body: async () => task,
    });
    expect(result.status).toBe(202);
    await community.settled();
    expect(community.contest(id, alice)).toMatchObject({
      standings: [{ name: 'bob', rank: 1, solved: 1, penalty: 22 }],
      attempts: [],
    });
    expect(community.contest(other.id).standings).toEqual([]);
    clock += 780000;
    const replay = new WebCommunity(storage, runner, { now: () => clock });
    expect(replay.contest(id, bob)).toMatchObject({
      phase: 'ended',
      problems: [{ solved: true }],
      standings: [{ mine: true, solved: 1 }],
    });
    expect(() => replay.submitContest(bob, id, task)).toThrow(/比赛时间/u);
    expect(replay.contest(id, alice).statistics).toEqual([
      { taskId: 'P033', attempts: 2, participants: 1, solved: 1, firstMinute: 2 },
    ]);
    expect(() => replay.startVirtual(bob, id, { confirmed: true })).toThrow(/不存在/u);
    expect(replay.practice(bob).attempts).toEqual([]);
    expect(replay.practice(bob).problems[0]).toMatchObject({ solved: false, solvers: 0 });
    expect(replay.ratings().players).toEqual([]);
    expect((await round(replay, clock + 60000)).id).toBe('C1');
  });

  it('only schedules current public versions and never reserves or republishes a withdrawn hosted problem', async () => {
    const { community } = setup();
    const input = hostedInputFor(community);
    for (const invalid of [
      { rated: true },
      { minutes: 14 },
      { acknowledged: false },
      { invitees: [] },
      { invitees: ['alice'] },
      { invitees: ['missing'] },
      { visibility: 'public' },
      { problems: [...input.problems, ...input.problems] },
      { problems: [{ id: 'P033', digest: 'stale' }] },
      { startsAt: new Date(clock + 31 * 86400000).toISOString() },
    ])
      expect(() => community.scheduleHosted(alice, { ...input, ...invalid })).toThrow();
    const task = await contribute(community, bob);
    const custom = { ...input, problems: [{ id: task.taskId, digest: task.digest }] };
    const { id } = community.scheduleHosted(alice, custom);
    clock += 60000;
    expect(community.contest(id, bob).problems).toHaveLength(1);
    community.moderate(bob, task.taskId, 'withdraw', {});
    expect(community.contest(id, bob).problems).toEqual([]);
    expect(() => community.submitContest(bob, id, task)).toThrow(/不存在/u);
    clock += 900000;
    expect(community.practice().problems.some(problem => problem.id === task.taskId)).toBe(false);
  });

  it('settles only rated rounds in order, keeps changes across renames and replays, and exposes no private fields', async () => {
    let now = clock;
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    service.setProfile(admin, { handle: 'host' });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    const first = await ratedRound(service, now + 1000, 31);
    const second = await ratedRound(service, now + 1000000, 32);
    expect(service.listContests().contests[0]?.rated).toBe(true);
    now += 1000;
    first.send(alice);
    first.send(bob, 'wrong');
    await service.settled();
    expect(service.ratings(alice).players).toEqual([]);
    now += 900000;
    const board = service.ratings(alice).players;
    expect(board).toMatchObject([
      { rank: 1, name: 'alice', rating: 1232, peak: 1232, games: 1, delta: 32, mine: true },
      { rank: 2, name: 'bob', rating: 1168, delta: -32, mine: false },
    ]);
    const playerId = board[0]!.id;
    expect(service.contest(first.id)).toMatchObject({
      ratingState: 'settled',
      standings: [{ playerId, change: { before: 1200, after: 1232, delta: 32 } }, { change: { after: 1168 } }],
    });
    const practice = service.practice().problems.at(-1)!;
    service.submitPractice(bob, { taskId: practice.id, digest: practice.digest, proof: 'trivial' });
    await service.settled();
    expect(service.ratings(alice).players).toEqual(board);
    service.setProfile(alice, { handle: 'renamed' });
    now += 100000;
    second.send(bob);
    second.send(alice, 'wrong');
    await service.settled();
    now += 900000;
    const replay = new WebCommunity(storage, runner, { now: () => now });
    const profile = replay.ratingProfile(playerId, alice);
    expect(profile).toEqual(service.ratingProfile(playerId, alice));
    expect(profile.player).toMatchObject({ name: 'renamed', rank: 2, peak: 1232, rating: 1194, delta: -38, games: 2 });
    expect(profile.history).toMatchObject([
      { id: first.id, rank: 1, participants: 2, after: 1232 },
      { id: second.id, rank: 2, participants: 2, before: 1232, after: 1194 },
    ]);
    const get = (path: string) =>
      handleCommunityRequest(replay, { method: 'GET', path, writable: false, body: async () => ({}) });
    const results = await Promise.all([
      get('/api/community/ratings'),
      get(`/api/community/ratings/${playerId}`),
      get(`/api/community/contests/${first.id}`),
    ]);
    expect(results[1]).toMatchObject({ status: 200, body: { player: { name: 'renamed', mine: false } } });
    expect(replay.memberProfile(playerId, alice).rating).toEqual({ player: profile.player, history: profile.history });
    expect(replay.memberProfile(playerId).solved).toBeUndefined();
    const json = JSON.stringify(results);
    for (const secret of [alice.key, bob.key, admin.key, 'private reference', 'trivial', 'wrong', 'tokenDigest'])
      expect(json).not.toContain(secret);
    await expect(get(`/api/community/ratings/${'0'.repeat(24)}`)).rejects.toMatchObject({ status: 404 });
  });

  it('waits for pending checks across rounds and skips interrupted-only participants and unsolved rounds', async () => {
    let now = clock;
    let finish!: () => void;
    const gate = new Promise<void>(resolve => {
      finish = resolve;
    });
    const { runner } = fakeRunner();
    const service = new WebCommunity(
      new WebStorage(),
      async (input, signal) => {
        if (input.source.includes('delayed')) await gate;
        if (input.source.includes('timeout')) return { exitCode: null, output: '', timedOut: true };
        return runner(input, signal);
      },
      { now: () => now, concurrency: 5 },
    );
    service.setProfile(admin, { handle: 'host' });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    const first = await ratedRound(service, now + 1000, 41);
    const second = await ratedRound(service, now + 2000, 42);
    const third = await ratedRound(service, now + 3000, 43);
    now += 4000;
    first.send(alice, 'trivial -- delayed');
    first.send(bob, 'timeout');
    second.send(alice, 'wrong');
    second.send(bob, 'wrong');
    await new Promise(resolve => setTimeout(resolve, 0));
    third.send(alice);
    third.send(bob);
    await new Promise(resolve => setTimeout(resolve, 0));
    now += 900000;
    expect(service.contest(third.id)).toMatchObject({ pending: 0, ratingState: 'waiting' });
    expect(service.ratings().players).toEqual([]);
    finish();
    await service.settled();
    expect(service.contest(first.id).ratingState).toBe('insufficient');
    expect(service.contest(second.id).ratingState).toBe('insufficient');
    expect(service.ratings().players).toMatchObject([
      { rank: 1, games: 1, rating: 1200, delta: 0 },
      { rank: 1, games: 1, rating: 1200, delta: 0 },
    ]);
  });

  it('rates the whole field, not just the top 50 visible standings', async () => {
    let now = clock;
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    service.setProfile(admin, { handle: 'host' });
    const round = await ratedRound(service, now + 1000, 51);
    now += 1000;
    const participants = Array.from({ length: 51 }, (_, index) => ({ key: index.toString(16).padStart(64, '0') }));
    for (const [index, actor] of participants.entries()) {
      service.setProfile(actor, { handle: `user${index}` });
      round.send(actor, index === 50 ? 'wrong' : 'trivial');
    }
    await service.settled();
    now += 900000;
    expect(service.contest(round.id).standings).toHaveLength(50);
    expect(service.contest(round.id, participants[50]).standings.at(-1)).toMatchObject({
      mine: true,
      rank: 51,
      change: { delta: -32 },
    });
    expect(service.ratings().players).toHaveLength(51);
  });

  it('locks a private contest revision and gates timed submissions independently of practice and tokens', async () => {
    let now = clock;
    const start = now + 60000;
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    const { id, draft, input } = await round(service, start);
    expect(service.drafts(admin).drafts[0]?.contestId).toBe(id);
    expect(() => service.scheduleContest(admin, input)).toThrow(/锁定/u);
    expect(() => service.saveDraft(admin, { ...contribution, id: draft.id, revision: 1 })).toThrow(/锁定/u);
    expect(() => service.publishDraft(admin, draft.id, { revision: 1, acknowledged: true })).toThrow(/锁定/u);
    expect(() => service.checkDraft(admin, draft.id, { revision: 1 })).toThrow(/锁定/u);
    const resumed = new WebCommunity(storage, runner, { now: () => now });
    expect(resumed.contest(id)).toMatchObject({ phase: 'upcoming', problemCount: 1, problems: [] });
    expect(
      JSON.stringify([
        resumed.contest(id),
        resumed.listContests(),
        resumed.practice(),
        resumed.overview(),
        resumed.home(),
      ]),
    ).not.toMatch(/Secret lemma|private reference|P1001|"organizer"\s*[,}]/u);
    expect(() => resumed.submitContest(alice, id, {})).toThrow(/比赛时间/u);
    expect(() => resumed.discussion(draft.id)).toThrow(/不存在/u);
    now = start;
    const problem = resumed.contest(id).problems[0]!;
    const submission = { taskId: problem.id, proof: 'trivial', digest: problem.digest };
    expect(problem.title.en).toBe('Secret lemma');
    expect(() =>
      resumed.interact(admin, problem.id, { action: 'post', kind: 'solution', body: 'test', digest: problem.digest }),
    ).toThrow(/不存在/u);
    expect(problem.hint.zh).toBe('');
    expect(() => resumed.submitPractice(alice, submission)).toThrow(/不存在/u);
    expect(() => resumed.submitContest(admin, id, submission)).toThrow(/管理员/u);
    expect(() => resumed.submitContest({ key: admin.key }, id, submission)).toThrow(/出题人/u);
    expect(() => resumed.submitContest(alice, id, submission)).toThrow(/公开名称/u);
    resumed.setProfile(alice, { handle: 'alice' });
    expect(() => resumed.submitContest(alice, id, { ...submission, taskId: 'P033' })).toThrow(/不存在/u);
    expect(() => resumed.submitContest(alice, id, { ...submission, digest: 'stale' })).toThrow(/更新/u);
    const route = {
      method: 'POST',
      path: `/api/community/contests/${id}/submissions`,
      writable: true,
      body: async () => submission,
    };
    await expect(handleCommunityRequest(resumed, route)).rejects.toMatchObject({ status: 401 });
    await expect(handleCommunityRequest(resumed, { ...route, actor: alice, viaToken: true })).rejects.toMatchObject({
      status: 403,
    });
    await expect(handleCommunityRequest(resumed, { ...route, actor: alice })).resolves.toMatchObject({ status: 202 });
    await resumed.settled();
    expect(resumed.contest(id).standings).toMatchObject([{ rank: 1, name: 'alice', solved: 1, penalty: 0 }]);
    expect(resumed.contest(id).attempts).toEqual([]);
    expect(resumed.practice(alice).attempts).toEqual([]);
    expect(resumed.standings().all).toEqual([]);
    expect(resumed.home()).toEqual({
      activity: [],
      hot: [],
      contributors: [],
      contests: [{ ...resumed.listContests().contests[0], phase: 'live' }],
    });
    expect(JSON.stringify(resumed.contest(id))).not.toMatch(/private reference|trivial|Reduce the base modulo six/u);
    now += 3600000;
    expect(() => resumed.submitContest(alice, id, submission)).toThrow(/比赛时间/u);
    expect(resumed.home()).toMatchObject({
      activity: [{ kind: 'problem', taskId: draft.id }],
      hot: [{ taskId: draft.id, solvers: 1 }],
    });
    expect(resumed.discussion(draft.id, alice).canExplain).toBe(true);
    expect(
      resumed.interact(alice, problem.id, {
        action: 'post',
        kind: 'solution',
        body: 'after the contest',
        digest: problem.digest,
      }).posts,
    ).toHaveLength(1);
    expect(resumed.practice(alice).attempts).toMatchObject([{ taskId: draft.id, status: 'accepted' }]);
    expect(resumed.practice(bob).attempts).toEqual([]);
    expect(resumed.practice(alice).problems.at(-1)).toMatchObject({
      id: draft.id,
      solved: true,
      solvers: 1,
      hint: { en: contribution.hint },
    });
    resumed.submitPractice(bob, submission);
    await resumed.settled();
    expect(resumed.practice().problems.at(-1)?.solvers).toBe(2);
    expect(resumed.contest(id).problems[0]?.solvers).toBe(1);
    expect(resumed.contest(id).standings).toHaveLength(1);
    expect(resumed.contest(id).rated).toBe(false);
    expect(resumed.ratings().players).toEqual([]);
  });

  it('keeps a virtual replay private, resumable and independent of official standings, solves and ratings', async () => {
    let now = clock;
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    service.setProfile(admin, { handle: 'host' });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    const start = now + 60_000;
    const { id, send } = await ratedRound(service, start, 87);
    const confirm = { confirmed: true };
    expect(() => service.startVirtual(bob, id, confirm)).toThrow(/原赛/u);
    now = start;
    send(alice);
    send(bob, 'simp');
    expect(() => service.startVirtual(bob, id, confirm)).toThrow(/原赛/u);
    now += 900_000;
    expect(() => service.startVirtual(bob, id, confirm)).toThrow(/原赛/u);
    await service.settled();
    const original = service.contest(id);
    const ratings = service.ratings();
    const practice = service.practice(bob);
    const home = service.home();
    const { id: taskId, digest } = original.problems[0]!;
    expect(() => service.startVirtual(admin, id, confirm)).toThrow(/管理员/u);
    expect(() => service.startVirtual({ key: admin.key }, id, confirm)).toThrow(/出题人/u);
    expect(() => service.startVirtual(bob, id, { ...confirm, startsAt: original.startsAt })).toThrow(/确认/u);
    const opened = service.startVirtual(bob, id, confirm);
    expect(opened).toMatchObject({
      phase: 'live',
      rated: false,
      virtual: { solved: 0, penalty: 0 },
      attempts: [],
      standings: [],
    });
    expect(opened.problems[0]).toMatchObject({ solved: false, hint: { en: '', zh: '' } });
    expect(Date.parse(opened.endsAt) - Date.parse(opened.startsAt)).toBe(900_000);
    expect(service.listContests(bob).contests[0]?.replay).toBe('live');
    expect(service.listContests(alice).contests[0]?.replay).toBeUndefined();
    expect(() => service.virtualContest(alice, id)).toThrow(/还没有/u);
    expect(() => service.submitVirtual(alice, id, {})).toThrow(/还没有/u);
    const attempt = { taskId, digest, proof: 'trivial -- private replay' };
    expect(() => service.submitVirtual(bob, id, { ...attempt, taskId: 'P033' })).toThrow(/不存在/u);
    expect(() => service.submitVirtual(bob, id, { ...attempt, digest: 'old' })).toThrow(/版本/u);
    expect(() => service.submitPractice(bob, { ...attempt, virtualContestId: id })).toThrow(/无效/u);
    now += 120_000;
    expect(service.startVirtual(bob, id, confirm).endsAt).toBe(opened.endsAt);
    const other = service.startVirtual(alice, id, confirm);
    expect(other.problems[0]?.solved).toBe(false);
    expect(other.startsAt).not.toBe(opened.startsAt);
    service.submitVirtual(bob, id, { ...attempt, proof: 'simp' });
    await service.settled();
    const sent = service.submitVirtual(bob, id, attempt).submission;
    await service.settled();
    expect(() => service.submission(alice, sent.id)).toThrow(/不存在/u);
    expect(() => service.submission(bob, sent.id, true)).toThrow(/Agent/u);
    expect(service.submission(bob, sent.id).submission.source).toContain('private replay');
    const resumed = new WebCommunity(storage, runner, { now: () => now });
    expect(resumed.virtualContest(alice, id).attempts).toEqual([]);
    expect(resumed.virtualContest(bob, id)).toMatchObject({
      virtual: { solved: 1, penalty: 22 },
      standings: [],
      endsAt: opened.endsAt,
    });
    now = Date.parse(opened.endsAt);
    expect(() => resumed.submitVirtual(bob, id, attempt)).toThrow(/比赛时间/u);
    expect(resumed.virtualContest(alice, id).phase).toBe('live');
    const result = resumed.startVirtual(bob, id, confirm);
    expect(result).toMatchObject({
      phase: 'ended',
      endsAt: opened.endsAt,
      virtual: { solved: 1, penalty: 22, rank: 2, field: 2 },
    });
    expect(result.standings.map(row => row.name)).toEqual(['alice', 'bob']);
    expect(JSON.stringify(result)).not.toMatch(/private replay|private reference|[abc]{64}|"change"/u);
    expect(resumed.contest(id).standings).toEqual(original.standings);
    expect(resumed.contest(id, bob).replay).toBe('ended');
    expect(resumed.contest(id, bob, true).replay).toBeUndefined();
    expect(resumed.ratings()).toEqual(ratings);
    expect(resumed.practice(bob)).toEqual(practice);
    expect(resumed.home()).toEqual(home);
  });

  it('uses the full original field for virtual ranks and waits for pre-deadline submissions', async () => {
    let now = clock;
    const { runner } = fakeRunner();
    const service = new WebCommunity(new WebStorage(), runner, { now: () => now });
    const start = now + 60_000;
    const { id } = await round(service, start);
    now = start;
    const problem = service.contest(id).problems[0]!;
    const attempt = { taskId: problem.id, digest: problem.digest, proof: 'trivial' };
    for (let index = 0; index < 52; index++) {
      const player = { key: index.toString(16).padStart(64, '0') };
      service.setProfile(player, { handle: `player${index}` });
      now = start + index * 60_000;
      service.submitContest(player, id, attempt);
      await service.settled();
    }
    now = start + 3_600_000;
    const opened = service.startVirtual(alice, id, { confirmed: true });
    service.startVirtual(bob, id, { confirmed: true });
    service.submitVirtual(bob, id, attempt);
    await service.settled();
    now = Date.parse(opened.endsAt) - 1;
    service.submitVirtual(alice, id, attempt);
    now++;
    const waiting = service.virtualContest(alice, id);
    expect(waiting.pending).toBe(1);
    expect(waiting.virtual?.rank).toBeUndefined();
    expect(waiting.standings).toEqual([]);
    await service.settled();
    const result = service.virtualContest(alice, id);
    expect(result.virtual).toMatchObject({ rank: 53, field: 52, solved: 1, penalty: 59 });
    expect(result.standings).toHaveLength(50);
    expect(service.virtualContest(bob, id).virtual).toMatchObject({ rank: 1, field: 52, solved: 1, penalty: 0 });
  });

  it('guards virtual routes, allows read-only recovery and stops replays on withdrawal', async () => {
    let now = clock;
    const storage = new WebStorage();
    const service = new WebCommunity(storage, fakeRunner().runner, { now: () => now });
    const { id } = await round(service, now + 60_000);
    now += 3_660_000;
    const path = `/api/community/contests/${id}/virtual`;
    const route = { method: 'POST', path, writable: true, body: async () => ({ confirmed: true }) };
    for (const request of [route, { ...route, method: 'GET' }, { ...route, path: `${path}/submissions` }]) {
      await expect(handleCommunityRequest(service, request)).rejects.toMatchObject({ status: 401 });
      await expect(handleCommunityRequest(service, { ...request, actor: bob, viaToken: true })).rejects.toMatchObject({
        status: 403,
      });
      if (request.method === 'POST')
        await expect(
          handleCommunityRequest(service, { ...request, actor: bob, writable: false }),
        ).rejects.toMatchObject({ status: 503 });
    }
    const offline = new WebCommunity(storage, undefined, { now: () => now });
    expect(() => offline.startVirtual(bob, id, { confirmed: true })).toThrow(/不可用/u);
    await expect(handleCommunityRequest(service, { ...route, actor: bob })).resolves.toMatchObject({
      status: 200,
      body: { phase: 'live' },
    });
    await expect(
      handleCommunityRequest(service, { ...route, method: 'GET', actor: bob, writable: false }),
    ).resolves.toMatchObject({ status: 200, body: { phase: 'live' } });
    const problem = service.virtualContest(bob, id).problems[0]!;
    const attempt = { taskId: problem.id, digest: problem.digest, proof: 'trivial' };
    service.submitVirtual(bob, id, attempt);
    service.moderate(admin, problem.id, 'withdraw', {});
    await service.settled();
    expect(() => service.startVirtual(alice, id, { confirmed: true })).toThrow(/撤下/u);
    expect(() => service.submitVirtual(bob, id, attempt)).toThrow(/撤下/u);
    expect(service.virtualContest(bob, id)).toMatchObject({
      problems: [],
      attempts: [{ interrupted: true }],
      virtual: { incomplete: true },
    });
  });

  it('preserves the arrival order of submissions in the same millisecond across restarts', async () => {
    let now = clock;
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    const { id } = await round(service, now + 1000);
    now += 1000;
    const problem = service.contest(id).problems[0]!;
    for (const proof of ['wrong', 'trivial'])
      service.submitContest(alice, id, { taskId: problem.id, digest: problem.digest, proof });
    await service.settled();
    const resumed = new WebCommunity(storage, runner, { now: () => now });
    expect(resumed.contest(id, alice).standings).toMatchObject([{ solved: 1, penalty: 20 }]);
    expect(resumed.contest(id, alice).attempts.map(item => item.status)).toEqual(['accepted', 'rejected']);
  });

  it('replays submission time, ties, wrong penalties and delayed checks even after the deadline', async () => {
    let now = clock;
    const start = now + 60000;
    const storage = new WebStorage();
    let finish!: () => void;
    const gate = new Promise<void>(resolve => {
      finish = resolve;
    });
    const sandbox = fakeRunner();
    const runner: WebPrecheckRunner = async (check, signal) => {
      if (check.source.includes('delay')) await gate;
      if (check.source.includes('timeout')) return { exitCode: null, timedOut: true, output: '' };
      return sandbox.runner(check, signal);
    };
    const service = new WebCommunity(storage, runner, { now: () => now, concurrency: 3 });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    const { id } = await round(service, start);
    now = start;
    const problem = service.contest(id).problems[0]!;
    const send = (person: typeof alice, proof: string) =>
      service.submitContest(person, id, { taskId: problem.id, digest: problem.digest, proof });
    send(alice, 'timeout');
    now += 1000;
    send(alice, 'wrong');
    await service.settled();
    now = start + 39 * 60000;
    send(alice, 'trivial -- delay');
    now += 60000;
    send(alice, 'trivial');
    now = start + 3600000 - 1;
    send(bob, 'trivial');
    now++;
    expect(service.contest(id)).toMatchObject({ phase: 'ended', pending: 3 });
    finish();
    await service.settled();
    const resumed = new WebCommunity(storage, runner, { now: () => now });
    expect(resumed.contest(id, alice)).toMatchObject({
      pending: 0,
      standings: [
        { name: 'alice', rank: 1, solved: 1, penalty: 59, mine: true },
        { name: 'bob', rank: 1, solved: 1, penalty: 59, mine: false },
      ],
    });
    expect(resumed.contest(id, bob).attempts).toHaveLength(1);
    expect(resumed.practice().problems.at(-1)?.solvers).toBe(2);
    expect(resumed.overview().activity).toEqual([]);
  });

  it('persists private and published lists in author order without exposing owners or personal progress', async () => {
    const { community, storage } = setup();
    const { taskId, digest, proof } = await contribute(community);
    const featured = community.practice().problems[0]!;
    const items = [
      { id: taskId, digest },
      { id: featured.id, digest: featured.digest },
    ];
    const fields = { title: '  My track  ', description: 'First steps', published: false, items };
    const { id, revision } = community.saveList(alice, fields);
    expect(community.practice().lists).toBe(true);
    expect(community.practiceLists(alice).lists).toMatchObject([{ id, title: 'My track', items, mine: true }]);
    for (const viewer of [undefined, bob, admin]) {
      expect(community.practiceLists(viewer).lists).toEqual([]);
      expect(() => community.practiceList(id, viewer)).toThrow(/未公开/u);
    }
    const publish = { ...fields, revision, published: true, items: [...items].reverse() };
    expect(() => community.saveList(bob, publish, id)).toThrow(/未公开/u);
    expect(community.saveList(alice, publish, id)).toEqual({ id, revision: 2 });
    expect(() => community.saveList(alice, publish, id)).toThrow(/已更新/u);
    expect(() => community.deleteList(alice, id, { revision })).toThrow(/已更新/u);
    expect(() => community.deleteList(bob, id, { revision: 2 })).toThrow(/未公开/u);
    const shared = community.practiceList(id);
    expect(shared).toMatchObject({ author: 'alice', items: publish.items, mine: false, published: true });
    expect(JSON.stringify(shared)).not.toMatch(/owner|[bc]{64}|proof|solved|attempts/u);
    community.submitPractice(bob, { taskId, digest, proof });
    await community.settled();
    const resumed = new WebCommunity(storage, fakeRunner().runner);
    expect(resumed.practiceLists(bob).lists).toEqual([shared]);
    expect(resumed.practice(bob).problems.find(problem => problem.id === taskId)?.solved).toBe(true);
    expect(resumed.practice(alice).problems.find(problem => problem.id === taskId)?.solved).toBe(false);
    resumed.saveList(alice, { ...fields, revision: 2 }, id);
    expect(() => resumed.practiceList(id, bob)).toThrow(/未公开/u);
    resumed.deleteList(alice, id, { revision: 3 });
    expect(resumed.practiceLists(alice).lists).toEqual([]);
    expect(resumed.practice(bob).problems.find(problem => problem.id === taskId)?.solved).toBe(true);
  });

  it('rejects hidden or changed goals and removes withdrawn items from every list projection', async () => {
    let now = clock;
    const community = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    community.setProfile(alice, { handle: 'alice' });
    const { draft, id: contestId } = await round(community, now + 60_000);
    const fields = { title: 'Track', description: '', published: true };
    const create = (...items: { id: string; digest: string }[]) => community.saveList(alice, { ...fields, items });
    const privateDraft = community.saveDraft(alice, contribution).draft;
    expect(() => create({ id: privateDraft.id, digest: 'draft' })).toThrow(/未公开/u);
    now += 60_000;
    const live = community.contest(contestId, alice).problems[0]!;
    const item = { id: draft.id, digest: live.digest };
    expect(() => create(item)).toThrow(/未公开/u);
    now += 3_600_000;
    expect(() => create({ ...item, digest: 'old' })).toThrow(/版本/u);
    const single = create(item);
    const lesson = community.practice().problems[0]!;
    const other = { id: lesson.id, digest: lesson.digest };
    const mixed = create(item, other);
    expect(community.practiceList(single.id).items).toEqual([item]);
    community.moderate(admin, draft.id, 'withdraw', {});
    expect(community.practiceLists().lists).toMatchObject([{ id: mixed.id, items: [other] }]);
    expect(community.practiceList(mixed.id, alice).items).toEqual([other]);
    expect(community.practiceList(single.id, alice).items).toEqual([]);
    expect(() => community.practiceList(single.id)).toThrow(/未公开/u);
    expect(() => create(item)).toThrow(/未公开/u);
  });

  it('limits list creation and requires a public handle only for publishing', () => {
    const { community } = setup();
    const { id, digest } = community.practice().problems[0]!;
    const item = { id, digest };
    const fields = { title: 'Track', description: '', items: [item], published: true };
    expect(() => community.saveList(admin, fields)).toThrow(/公开名称/u);
    expect(() => community.saveList(alice, { ...fields, items: [] })).toThrow(/至少/u);
    expect(() => community.saveList(alice, { ...fields, items: [item, item] })).toThrow(/重复/u);
    expect(() => community.saveList(alice, { ...fields, items: Array(51).fill(item) })).toThrow(/无效/u);
    expect(() => community.saveList(alice, { ...fields, title: ' ' })).toThrow(/无效/u);
    expect(() => community.saveList(alice, { ...fields, owner: bob.key })).toThrow(/无效/u);
    const empty = { ...fields, published: false, items: [] };
    const first = community.saveList(admin, empty);
    for (let index = 1; index < 20; index++) community.saveList(admin, empty);
    expect(() => community.saveList(admin, empty)).toThrow(/20/u);
    expect(community.saveList(admin, { ...empty, revision: 1 }, first.id).revision).toBe(2);
    expect(community.saveList(alice, fields).revision).toBe(1);
  });

  it('keeps list bookmarks personal and idempotent across restarts, edits and unpublishing', async () => {
    const { community, storage } = setup();
    const items = community
      .practice()
      .problems.slice(0, 2)
      .map(({ id, digest }) => ({ id, digest }));
    const fields = { title: 'Algebra', description: '', items, published: true };
    const source = community.saveList(alice, fields);
    const second = community.saveList(alice, { ...fields, title: 'Second' });
    const path = `/api/community/practice/lists/${source.id}`;
    const request = {
      path: `${path}/bookmark`,
      method: 'POST',
      actor: bob,
      writable: true,
      body: async () => ({ enabled: true }),
    };
    expect(community.practice().listActions).toBe(true);
    await expect(handleCommunityRequest(community, request)).resolves.toEqual({
      status: 200,
      body: { bookmarked: true },
    });
    community.bookmarkList(bob, second.id, { enabled: true });
    community.bookmarkList(bob, source.id, { enabled: true });
    expect(community.library(bob).savedLists?.map(entry => entry.id)).toEqual([second.id, source.id]);
    expect(community.library(alice).savedLists).toEqual([]);
    expect(community.practiceList(source.id, alice).bookmarked).toBeUndefined();
    expect(community.practiceList(source.id).bookmarked).toBeUndefined();
    const tokenRead = { ...request, method: 'GET', path, viaToken: true };
    await expect(handleCommunityRequest(community, tokenRead)).resolves.toEqual({
      status: 200,
      body: community.practiceList(source.id),
    });
    const resumed = new WebCommunity(storage, fakeRunner().runner);
    const updated = { ...fields, title: 'Revised', items: [...items].reverse(), revision: 1 };
    resumed.saveList(alice, updated, source.id);
    expect(resumed.practiceList(source.id, bob)).toMatchObject({ bookmarked: true, items: updated.items, revision: 2 });
    expect(resumed.practiceLists(bob).lists.filter(entry => entry.bookmarked)).toHaveLength(2);
    expect(resumed.library(bob).savedLists?.[1]).toMatchObject({ title: 'Revised', items: updated.items });
    resumed.saveList(alice, { ...updated, revision: 2, published: false }, source.id);
    resumed.deleteList(alice, second.id, { revision: 1 });
    expect(resumed.library(bob).savedLists).toEqual([]);
    expect(resumed.practiceLists(bob).lists).toEqual([]);
    expect(() => resumed.bookmarkList(bob, source.id, { enabled: true })).toThrow(/未公开/u);
    expect(() => resumed.copyList(bob, source.id, { revision: 3 })).toThrow(/未公开/u);
    for (const enabled of [false, false])
      expect(resumed.bookmarkList(bob, source.id, { enabled })).toEqual({ bookmarked: false });
    resumed.saveList(alice, { ...updated, revision: 3 }, source.id);
    expect(resumed.practiceList(source.id, bob).bookmarked).toBeUndefined();
  });

  it('copies the visible order into a new private list without copying authorship, bookmarks or text', async () => {
    const { community } = setup();
    const extra = await contribute(community);
    const items = community
      .practice()
      .problems.slice(0, 2)
      .map(({ id, digest }) => ({ id, digest }));
    items.splice(1, 0, { id: extra.taskId, digest: extra.digest });
    const fields = { title: 'Sequence', description: 'Original notes', items, published: true };
    const source = community.saveList(alice, fields);
    community.bookmarkList(bob, source.id, { enabled: true });
    expect(() => community.copyList(bob, source.id, { revision: 2 })).toThrow(/已更新/u);
    expect(() => community.copyList(bob, source.id, { revision: 1, published: true })).toThrow(/无效/u);
    const route = {
      path: `/api/community/practice/lists/${source.id}/copy`,
      actor: bob,
      method: 'POST',
      writable: true,
      body: async () => ({ revision: 1 }),
    };
    const copied = await handleCommunityRequest(community, route);
    expect(copied.status).toBe(201);
    const { id } = copied.body as { id: string };
    expect(id).not.toBe(source.id);
    expect(community.practiceList(id, bob)).toMatchObject({
      title: fields.title,
      items,
      description: '',
      published: false,
      author: 'bob',
      mine: true,
      revision: 1,
    });
    expect(community.practiceList(id, bob).bookmarked).toBeUndefined();
    expect(() => community.practiceList(id, alice)).toThrow(/未公开/u);
    community.saveList(alice, { ...fields, title: 'New', items: [...items].reverse(), revision: 1 }, source.id);
    expect(community.practiceList(id, bob).items).toEqual(items);
    expect(() => community.copyList(bob, source.id, { revision: 1 })).toThrow(/已更新/u);
    community.moderate(admin, extra.taskId, 'withdraw', {});
    const visible = items.filter(item => item.id !== extra.taskId);
    expect(community.library(bob).savedLists?.[0]?.items).toEqual([...visible].reverse());
    expect(community.practiceList(id, bob).items).toEqual(visible);
    const latest = community.copyList(admin, source.id, { revision: 2 });
    expect(community.practiceList(latest.id, admin).items).toEqual([...visible].reverse());
    community.deleteList(alice, source.id, { revision: 2 });
    expect(community.library(bob).savedLists).toEqual([]);
    expect(community.practiceList(id, bob).items).toEqual(visible);
    expect(() => community.copyList(bob, source.id, { revision: 2 })).toThrow(/未公开/u);
  });

  it('reclaims inaccessible list bookmark slots without bypassing the private list limit', () => {
    const { community } = setup();
    const { id, digest } = community.practice().problems[0]!;
    const fields = { title: 'Track', description: '', items: [{ id, digest }], published: true };
    const authors = Array.from({ length: 5 }, (_, index) => ({ key: String(index).repeat(64) }));
    for (const [index, author] of authors.entries()) {
      community.setProfile(author, { handle: `author_${index}` });
      for (let count = 0; count < 20; count++) {
        const created = community.saveList(author, fields);
        community.bookmarkList(bob, created.id, { enabled: true });
      }
    }
    const next = community.saveList(alice, fields);
    expect(() => community.bookmarkList(bob, next.id, { enabled: true })).toThrow(/100/u);
    expect(() => community.copyList(authors[0]!, next.id, { revision: 1 })).toThrow(/20/u);
    const removed = community.library(bob).savedLists![0]!;
    community.deleteList(authors[4]!, removed.id, { revision: 1 });
    community.bookmarkList(bob, next.id, { enabled: true });
    const saved = community.library(bob).savedLists!;
    expect(saved).toHaveLength(100);
    expect(saved[0]?.id).toBe(next.id);
  });

  it('limits agent reads to public lists and restricts writes to signed-in browser sessions', async () => {
    const { community } = setup();
    const path = '/api/community/practice/lists';
    const fields = { title: 'Study', description: '', items: [], published: false };
    const request = { method: 'POST', path, writable: true, body: async () => fields };
    const created = await handleCommunityRequest(community, { ...request, actor: alice });
    expect(created.status).toBe(201);
    const detail = `${path}/${(created.body as { id: string }).id}`;
    for (const target of [path, detail, `${detail}/delete`, `${detail}/bookmark`, `${detail}/copy`]) {
      const route = { ...request, path: target };
      await expect(handleCommunityRequest(community, route)).rejects.toMatchObject({ status: 401 });
      await expect(handleCommunityRequest(community, { ...route, actor: alice, viaToken: true })).rejects.toMatchObject(
        { status: 403 },
      );
      await expect(
        handleCommunityRequest(community, { ...route, actor: alice, writable: false }),
      ).rejects.toMatchObject({ status: 503 });
    }
    const get = { ...request, method: 'GET', actor: alice, writable: false };
    await expect(handleCommunityRequest(community, { ...get, path: detail })).resolves.toMatchObject({
      body: { mine: true },
    });
    await expect(handleCommunityRequest(community, { ...get, viaToken: true })).resolves.toMatchObject({
      body: { lists: [] },
    });
    await expect(handleCommunityRequest(community, { ...get, viaToken: true, path: detail })).rejects.toMatchObject({
      status: 404,
    });
  });

  it('previews and settles the daily goal once, including a late third solve and simultaneous badge unlocks', async () => {
    let now = Date.parse('2026-12-14T15:59:50Z');
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    const catalog = service.practice();
    const submit = (taskId: string, proof = 'trivial') => {
      const { digest } = catalog.problems.find(problem => problem.id === taskId)!;
      now += 1000;
      return service.submitPractice(alice, { taskId, digest, proof }).submission.id;
    };
    submit('P033');
    await service.settled();
    submit('P033');
    await service.settled();
    submit('P045');
    await service.settled();
    submit('P060', 'simp');
    await service.settled();
    const before = service.practice(alice).rewards!;
    expect(before.today).toEqual({ solved: 2, xp: 50 });
    const third = catalog.problems.find(problem => problem.id === 'P060')!;
    const preview = projectFirstSolve(before, { ...third, difficulty: 1800 }).receipt;
    expect(preview).toMatchObject({
      xp: 50,
      goalBonus: true,
      dailyBonus: false,
      badges: ['comeback', 'advanced', 'explorer'],
    });
    expect(before.progress.comeback).toBe(0);
    const id = submit('P060');
    now = Date.parse('2026-12-14T16:00:00Z');
    await service.settled();
    const after = service.refreshPractice(alice, catalog.catalogVersion!, true).rewards!;
    expect(after.recent[id]).toEqual(preview);
    expect(after.unlocked.explorer).toEqual({ taskId: 'P060', date: '2026-12-14' });
    expect(after).toMatchObject({ today: { solved: 0, xp: 0 }, xp: 100, retries: [] });
    for (const task of ['P060', 'P034', 'P046', 'P035', 'P036']) {
      submit(task);
      await service.settled();
    }
    const restored = new WebCommunity(storage, runner, { now: () => now }).practice(alice).rewards!;
    expect(restored).toMatchObject({ today: { solved: 4, xp: 130 }, xp: 230, level: 3 });
    expect(Object.values(restored.recent).filter(item => item.goalBonus)).toHaveLength(2);
    expect(restored.unlocked.explorer).toEqual(after.unlocked.explorer);
    expect(service.practice(bob).rewards).toMatchObject({ today: { solved: 0, xp: 0 }, unlocked: {} });
  });

  it('grants first solves and badges once, using the UTC+8 submission day across retries and restarts', async () => {
    let now = Date.parse('2026-12-14T15:59:58Z');
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    const publicView = service.practice();
    const submit = (taskId: string, proof = 'trivial') => {
      const { digest } = publicView.problems.find(problem => problem.id === taskId)!;
      return service.submitPractice(alice, { taskId, digest, proof }).submission.id;
    };
    expect(publicView.rewards).toBeUndefined();
    submit('P033', 'simp');
    await service.settled();
    expect(service.practice(alice).rewards).toMatchObject({ xp: 0, level: 1, bonusClaimed: false, recent: {} });
    now += 1000;
    const first = submit('P033');
    now += 2000;
    await service.settled();
    const earned = service.practice(alice).rewards!;
    expect(earned).toMatchObject({ xp: 30, level: 1, nextLevel: 50, bonusClaimed: false });
    expect(earned.recent[first]).toEqual({ xp: 30, dailyBonus: true, badges: ['first', 'comeback'] });
    const repeat = submit('P033');
    await service.settled();
    expect(service.practice(alice).rewards).toEqual(earned);
    now++;
    const advanced = submit('P060');
    await service.settled();
    now++;
    const third = submit('P045');
    await service.settled();
    const refresh = service.refreshPractice(alice, publicView.catalogVersion!, true);
    const rewards = refresh.rewards!;
    expect(rewards).toMatchObject({ xp: 90, level: 2, levelStart: 50, nextLevel: 150, bonusClaimed: true });
    expect(rewards.recent[repeat]).toBeUndefined();
    expect(service.practice(alice).rewards).toEqual(rewards);
    expect(rewards.recent[advanced]).toEqual({ xp: 40, dailyBonus: true, levelUp: 2, badges: ['advanced'] });
    expect(rewards.recent[third]).toEqual({ xp: 20, dailyBonus: false, badges: ['explorer'] });
    expect(rewards.progress).toMatchObject({ explorer: 3, specialist: 1, sevenDays: 2, ten: 3 });
    expect(service.practice(alice, false).rewards).toBeUndefined();
    expect(service.practice(bob).rewards).toMatchObject({ xp: 0, recent: {} });
    expect(new WebCommunity(storage, runner, { now: () => now }).practice(alice).rewards).toEqual(rewards);
    expect(service.ratings().players).toEqual([]);
  });

  it('covers every built-in exercise once and keeps training personal and independent of featured contributions', async () => {
    const { community } = setup();
    const { problems, training } = community.practice();
    expect(training?.tracks.map(track => [track.id, track.taskIds.length])).toEqual([
      ['algebra', 40],
      ['numbertheory', 72],
      ['combinatorics', 61],
      ['sequences', 32],
      ['functions', 23],
      ['inequalities', 55],
      ['geometry', 31],
      ['probability', 35],
      ['analysis', 20],
      ['graphs', 46],
      ['structures', 32],
      ['trigonometry', 21],
      ['diophantine', 41],
      ['fractions', 135],
      ['reciprocals', 60],
      ['radicals', 131],
      ['quadratic', 62],
      ['convexity', 22],
      ['series', 38],
      ['complex', 14],
      ['euclidean', 26],
      ['permutations', 16],
      ['linear', 44],
      ['measure', 15],
      ['differentiation', 258],
      ['convex', 204],
      ['holomorphic', 316],
      ['special', 479],
      ['operators', 242],
      ['fourier', 69],
      ['normed', 338],
      ['integral', 317],
      ['functionspaces', 302],
      ['measures', 467],
      ['measuremaps', 159],
      ['kernels', 136],
      ['processes', 126],
      ['distributions', 131],
      ['metric', 236],
      ['topgroups', 175],
      ['compact', 147],
      ['topology', 405],
      ['dynamical', 68],
      ['incidence', 202],
      ['manifolds', 88],
      ['schemes', 62],
      ['homotopy', 29],
      ['categories', 15],
      ['matrices', 157],
      ['multilinear', 89],
      ['affine', 109],
      ['modules', 307],
      ['polynomials', 411],
      ['formalseries', 276],
      ['ideals', 311],
      ['integers', 225],
      ['commutative', 432],
      ['extensions', 201],
      ['lie', 141],
      ['ordered', 173],
      ['sums', 72],
      ['algebraic', 181],
      ['symmetries', 188],
      ['groups', 118],
      ['arithmetic', 172],
      ['algnumbers', 155],
      ['sequencesnat', 333],
      ['simplegraphs', 181],
      ['extremal', 198],
      ['finitesets', 156],
      ['discrete', 146],
      ['order', 243],
      ['foundations', 54],
    ]);
    expect(new Set(problems.map(problem => problem.topic.en)).size).toBe(training!.tracks.length);
    expect(training?.tracks.flatMap(track => track.taskIds).sort()).toEqual(problems.map(problem => problem.id));
    for (const track of training!.tracks) {
      const tasks = track.taskIds.map(id => problems.find(problem => problem.id === id)!);
      expect(new Set(tasks.map(task => task.topic.en)).size).toBe(1);
      const levels = tasks.map(task => task.difficulty);
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
    }
    expect(training?.stats).toBeUndefined();
    expect(training?.next).toEqual({ taskId: 'P033', reason: 'level' });
    const problem = await contribute(community);
    community.moderate(admin, problem.taskId, 'feature', { featured: true });
    community.submitPractice(bob, problem);
    await community.settled();
    const personal = community.practice(bob).training!;
    expect(community.practice(bob).rewards?.xp).toBe(0);
    expect(personal.tracks).toEqual(training?.tracks);
    expect(personal.stats?.streak).toBe(0);
    expect(personal.next).toEqual(training?.next);
    expect(community.practice(alice).training?.stats?.streak).toBe(0);
    const route = {
      path: '/api/community/practice',
      method: 'GET',
      actor: bob,
      writable: false,
      body: async () => ({}),
    };
    const token = await handleCommunityRequest(community, { ...route, viaToken: true });
    expect(JSON.stringify(token.body)).not.toContain('"training"');
    await expect(handleCommunityRequest(community, route)).resolves.toMatchObject({ body: { training: personal } });
    expect(JSON.stringify(personal)).not.toMatch(/private reference|digest|trivial|P1001|[abc]{64}/u);
  });

  const participant = (index: number) => ({ key: (index + 100).toString(16).padStart(64, '0') });
  async function sampleAttempts(service: WebCommunity, taskId: string, firstPasses: number, participants = 20) {
    const { digest } = service.practice().problems.find(task => task.id === taskId)!;
    for (let index = 0; index < participants; index++) {
      service.submitPractice(participant(index), { taskId, digest, proof: index < firstPasses ? 'trivial' : 'simp' });
    }
    await service.settled();
    return { taskId, digest };
  }

  it('calibrates using distinct first attempts in submission order even when checks finish out of order', async () => {
    const storage = new WebStorage();
    let now = clock;
    let release!: () => void;
    const gate = new Promise<void>(resolve => {
      release = resolve;
    });
    const { runner } = fakeRunner();
    const service = new WebCommunity(
      storage,
      async (input, signal) => {
        if (input.source.includes('slow')) await gate;
        if (input.source.includes('timeout')) return { timedOut: true, output: '', exitCode: null };
        return runner(input, signal);
      },
      { now: () => now, concurrency: 2 },
    );
    const current = () => service.practice().problems.find(task => task.id === 'P045')!;
    const version = await sampleAttempts(service, 'P045', 5, 19);
    now++;
    service.submitPractice(participant(18), { ...version, proof: 'trivial' });
    service.submitPractice(participant(20), { ...version, proof: 'simp -- timeout' });
    await service.settled();
    expect(current().calibration).toEqual({ baseline: 1800 });
    expect(current().difficulty).toBe(1800);
    now++;
    service.submitPractice(participant(19), { ...version, proof: 'simp -- slow' });
    const later = service.submitPractice(participant(19), { ...version, proof: 'trivial' });
    try {
      await expect
        .poll(() => service.submission(participant(19), later.submission.id).submission.status)
        .toBe('accepted');
      expect(current().calibration?.sample).toEqual({ participants: 20, firstPasses: 6 });
    } finally {
      release();
    }
    await service.settled();
    expect(current()).toMatchObject({ digest: version.digest, difficulty: 2000, solvers: 7 });
    expect(service.practice(participant(19)).rewards).toMatchObject({ xp: 30, progress: { advanced: 0 } });
    expect(service.practice(participant(20)).rewards?.xp).toBe(0);
    expect(current().calibration).toEqual({ baseline: 1800, sample: { participants: 20, firstPasses: 5 } });
    const replay = new WebCommunity(storage, runner);
    expect(replay.practice().problems.find(task => task.id === 'P045')).toEqual(current());
    now++;
    service.submitPractice(participant(20), { ...version, proof: 'trivial' });
    await service.settled();
    expect(current()).toMatchObject({
      difficulty: 1800,
      calibration: { baseline: 1800, sample: { participants: 21, firstPasses: 6 } },
    });
    expect(service.ratings().players).toEqual([]);
  });

  it('uses calibrated levels for tracks, insights, recommendations and future plans without rescheduling saved work', async () => {
    const { community } = setup();
    const initial = community.practice(alice);
    const plan = community.savePlan(alice, { date: initial.plan!.date, revision: 0, target: 1800, daily: 2 });
    expect(plan.days.flatMap(day => day.items).some(item => item.taskId === 'P033')).toBe(true);
    await sampleAttempts(community, 'P033', 0);
    await sampleAttempts(community, 'P034', 20);
    await sampleAttempts(community, 'P045', 5);
    await sampleAttempts(community, 'P046', 15);
    await sampleAttempts(community, 'P060', 0);
    const data = community.practice(alice);
    expect(data.plan).toEqual(plan);
    expect(data.training?.next).toEqual({ taskId: 'P034', reason: 'level' });
    const levels = new Map(data.problems.map(task => [task.id, task.difficulty]));
    expect(['P033', 'P034', 'P045', 'P046', 'P060'].map(id => levels.get(id))).toEqual([2000, 1600, 2000, 1600, 2000]);
    const numberTheory = data.training!.tracks.find(track => track.id === 'numbertheory')!;
    expect(numberTheory.taskIds.slice(0, 5)).toEqual(['P046', 'P070', 'P071', 'P072', 'P045']);
    expect(data.insights?.levels.find(level => level.difficulty === 1600)?.total).toBe(2);
    const revised = community.savePlan(alice, { date: plan.date, revision: plan.revision, target: 1800, daily: 2 });
    expect(revised.days.flatMap(day => day.items.map(item => item.taskId))).not.toContain('P033');
    expect(community.practice(participant(0)).insights?.tracks.find(track => track.id === 'numbertheory')?.peak).toBe(
      2000,
    );
  });

  it('leaves author estimates immutable and excludes self-tests, private checks, competitions and other versions', async () => {
    const { community, storage, runner } = setup();
    const task = await contribute(community);
    community.submitPractice(alice, task);
    await community.settled();
    await sampleAttempts(community, task.taskId, 0, 19);
    const extra = [
      { contestId: 'C1' },
      { virtualContestId: 'V1' },
      { reference: 1 },
      { interrupted: true },
      { digest: 'stale' },
    ];
    for (const [index, fields] of extra.entries()) {
      const id = `excluded${index}`;
      storage.saveRecord(['community', 'submissions', `${id}.json`], {
        id,
        taskId: task.taskId,
        owner: participant(100 + index).key,
        source: 'private example',
        status: 'accepted',
        submittedAt: new Date(clock).toISOString(),
        practice: { digest: task.digest, ...fields },
      });
    }
    const restarted = new WebCommunity(storage, runner);
    const problem = () => restarted.practice().problems.find(entry => entry.id === task.taskId)!;
    expect(problem().calibration).toEqual({ baseline: 800 });
    restarted.submitPractice(bob, { ...task, proof: 'simp' });
    await restarted.settled();
    expect(problem().difficulty).toBe(1000);
    expect(problem().calibration).toEqual({ baseline: 800, sample: { participants: 20, firstPasses: 0 } });
    expect(restarted.drafts(alice).drafts[0]?.difficulty).toBe(800);
    expect(JSON.stringify(problem())).not.toMatch(/private example|private reference|accounts|firstAttempts/u);
    expect(restarted.practice(bob, false).problems.at(-1)?.calibration).toEqual(problem().calibration);
  });

  it('applies advanced difficulty limits to contributions, recommendations and weekly plans without affecting ratings', async () => {
    let now = Date.parse('2026-12-14T02:00:00Z');
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    for (const difficulty of [1800, 2000]) {
      expect(service.saveDraft(alice, { ...contribution, difficulty }).draft.difficulty).toBe(difficulty);
    }
    for (const difficulty of [1900, 2200]) {
      expect(() => service.saveDraft(alice, { ...contribution, difficulty })).toThrow();
    }
    const send = async (taskId: string, proof: string) => {
      const { digest } = service.practice().problems.find(task => task.id === taskId)!;
      now++;
      service.submitPractice(alice, { taskId, digest, proof });
      await service.settled();
    };
    await send('P033', 'trivial');
    expect(service.practice(alice).training?.next).toEqual({ taskId: 'P034', reason: 'topic' });
    expect(service.practice(alice).plan?.target).toBe(2000);
    await send('P059', 'trivial');
    const { plan, insights } = service.practice(alice);
    expect(plan?.target).toBe(2000);
    expect(insights?.levels.slice(-2)).toEqual([
      { difficulty: 1800, total: 3334, attempted: 1, solved: 1 },
      { difficulty: 2000, total: 7738, attempted: 1, solved: 1 },
    ]);
    await send('P060', 'simp');
    const settings = { date: plan!.date, daily: 1 };
    const lower = service.savePlan(alice, { ...settings, revision: 0, target: 1800 });
    expect(lower.days.flatMap(day => day.items.map(item => item.taskId))).not.toContain('P060');
    const upper = service.savePlan(alice, { ...settings, revision: lower.revision, target: 2000 });
    expect(upper.days[0]?.items[0]).toMatchObject({ taskId: 'P060', kind: 'retry' });
    expect(service.ratings().players).toEqual([]);
  });

  it('builds a private weekly plan with a daily limit, a difficulty cap and no duplicate tasks', async () => {
    const now = Date.parse('2026-12-14T02:00:00Z');
    const storage = new WebStorage();
    const service = new WebCommunity(storage, fakeRunner().runner, { now: () => now });
    const input = { revision: 0, date: '2026-12-14', target: 1800, daily: 2 };
    const request = {
      path: '/api/community/practice/plan',
      method: 'POST',
      actor: alice,
      writable: true,
      body: async () => input,
    };
    expect(service.practice(alice).plan).toMatchObject({ active: false, revision: 0, target: 1800 });
    expect(service.practice().plan).toBeUndefined();
    expect(service.practice(alice, false).plan).toBeUndefined();
    await expect(handleCommunityRequest(service, { ...request, actor: undefined })).rejects.toMatchObject({
      status: 401,
    });
    await expect(handleCommunityRequest(service, { ...request, viaToken: true })).rejects.toMatchObject({
      status: 403,
    });
    await expect(handleCommunityRequest(service, { ...request, writable: false })).rejects.toMatchObject({
      status: 503,
    });
    for (const invalid of [
      { target: 900 },
      { target: 2200 },
      { daily: 4 },
      { daily: 1.5 },
      { daily: 0 },
      { taskIds: ['P033'] },
    ]) {
      expect(() => service.savePlan(alice, { ...input, ...invalid })).toThrow(/设置无效/u);
    }
    const response = await handleCommunityRequest(service, request);
    const result = service.practice(alice).plan!;
    expect(response).toEqual({ status: 200, body: result });
    expect(result).toMatchObject({ active: true, revision: 1, target: 1800, daily: 2 });
    expect(result.days.map(day => day.items.length)).toEqual([2, 2, 2, 2, 2, 2, 2]);
    const ids = result.days.flatMap(day => day.items.map(item => item.taskId));
    expect(ids).toEqual(
      service
        .practice()
        .problems.filter(task => task.difficulty === 1800)
        .slice(0, result.days.length * result.daily)
        .map(task => task.id),
    );
    expect(JSON.stringify(result)).not.toMatch(/owner|digest|source|[abc]{64}/u);
    expect(service.practice(bob).plan?.active).toBe(false);
    await expect(handleCommunityRequest(service, request)).rejects.toMatchObject({ status: 409 });
    expect(new WebCommunity(storage, fakeRunner().runner, { now: () => now }).practice(alice).plan).toEqual(result);
    expect(service.ratings().players).toEqual([]);
  });

  it('plans retries, topic reinforcement and spaced review without crediting an early repeat', async () => {
    let now = Date.parse('2026-12-14T12:00:00Z');
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    const tasks = service.practice().problems;
    const submit = async (taskId: string, proof: string) => {
      now++;
      service.submitPractice(alice, { taskId, digest: tasks.find(task => task.id === taskId)!.digest, proof });
      await service.settled();
    };
    await submit('P045', 'simp');
    await submit('P045', 'trivial');
    await submit('P057', 'simp');
    const plan = () => service.practice(alice).plan!;
    const result = service.savePlan(alice, { date: plan().date, revision: 0, target: 1800, daily: 2 });
    expect(result.days[0]?.items).toEqual([
      { taskId: 'P057', kind: 'retry', state: 'open' },
      { taskId: 'P046', kind: 'focus', state: 'open' },
    ]);
    const review = () => plan().days[1]?.items[0];
    expect(review()).toEqual({ taskId: 'P045', kind: 'review', state: 'locked' });
    await submit('P045', 'trivial');
    expect(review()?.state).toBe('locked');
    await submit('P057', 'trivial');
    await submit('P057', 'simp');
    expect(plan().days[0]?.items[0]?.state).toBe('done');
    now = Date.parse('2026-12-14T16:00:00Z');
    expect(review()?.state).toBe('open');
    await submit('P045', 'trivial');
    expect(review()?.state).toBe('done');
    const revised = service.savePlan(alice, { date: plan().date, revision: 1, target: 1800, daily: 1 });
    expect(revised.days[0]).toEqual({
      date: '2026-12-14',
      items: [
        { taskId: 'P057', kind: 'retry', state: 'done' },
        { taskId: 'P046', kind: 'focus', state: 'open' },
      ],
    });
    expect(revised.days[1]?.items).toEqual([{ taskId: 'P045', kind: 'review', state: 'done' }]);
    expect(revised.days[2]?.items[0]?.taskId).toBe('P058');
  });

  it('keeps pending plan tasks stable, skips interrupted checks and rolls weeks at UTC+8 Monday', async () => {
    let now = Date.parse('2026-12-20T15:59:59.900Z');
    const { runner } = fakeRunner();
    const service = new WebCommunity(
      new WebStorage(),
      async (input, signal) =>
        input.source.includes('timeout') ? { timedOut: true, output: '', exitCode: 1 } : runner(input, signal),
      { now: () => now },
    );
    const input = { revision: 0, date: '2026-12-20', target: 1800, daily: 3 };
    const state = () => service.practice(alice).plan!;
    const initial = service.savePlan(alice, input);
    expect(initial.days.map(day => day.items.length)).toEqual([0, 0, 0, 0, 0, 0, 3]);
    const { id: taskId, digest } = service.practice().problems[0]!;
    service.submitPractice(alice, { taskId, digest, proof: 'simp -- timeout' });
    expect(state().days[6]!.items[0]!.state).toBe('pending');
    const edited = service.savePlan(alice, { ...input, revision: 1, daily: 1 });
    expect(edited.days[6]?.items).toEqual([{ taskId, state: 'pending', kind: 'learn' }]);
    await service.settled();
    expect(state().days[6]!.items[0]!.state).toBe('open');
    service.submitPractice(alice, { taskId, digest, proof: 'trivial' });
    now += 100;
    await service.settled();
    expect(state()).toMatchObject({ date: '2026-12-21', revision: 2, daily: 1, target: 1800, active: false });
    expect(state().days.flatMap(day => day.items)).toEqual([]);
    expect(() => service.savePlan(alice, { ...input, revision: 2 })).toThrow(/日期/u);
    const current = service.savePlan(alice, { ...input, date: state().date, revision: 2, daily: 1 });
    expect(current.days[0]?.items[0]?.taskId).toBe('P034');
    expect(current.days.flatMap(day => day.items).some(item => item.taskId === taskId)).toBe(false);
  });

  it('counts insights from first solves by submission day across UTC+8 midnight and the 30-day boundary', async () => {
    let now = Date.parse('2026-12-14T15:59:59.999Z');
    const storage = new WebStorage();
    const service = new WebCommunity(storage, fakeRunner().runner, { now: () => now });
    const problems = service.practice().problems;
    const solve = (taskId: string) =>
      service.submitPractice(alice, {
        taskId,
        digest: problems.find(problem => problem.id === taskId)!.digest,
        proof: 'trivial',
      });
    const insights = () => service.practice(alice).insights!;
    expect(insights().days).toHaveLength(30);
    expect(insights().tracks.every(track => !track.attempted && !track.peak && !track.reviewing)).toBe(true);
    expect(insights().next).toEqual({ taskId: 'P033', reason: 'level' });
    solve('P033');
    now++;
    await service.settled();
    solve('P033');
    solve('P034');
    await service.settled();
    solve('P057');
    await service.settled();
    expect(insights().days.slice(-2)).toEqual([
      { date: '2026-12-14', added: 1, solved: 1 },
      { date: '2026-12-15', added: 2, solved: 3 },
    ]);
    expect(insights().levels).toEqual([
      { difficulty: 1800, total: 3334, attempted: 3, solved: 3 },
      { difficulty: 2000, total: 7738, attempted: 0, solved: 0 },
    ]);
    expect(insights().tracks[0]).toMatchObject({ id: 'algebra', total: 40, attempted: 2, solved: 2, peak: 1800 });
    now += 29 * 86_400_000;
    expect(insights().days[0]).toEqual({ date: '2026-12-15', added: 2, solved: 3 });
    now += 86_400_000;
    expect(insights().days.every(day => day.added === 0 && day.solved === 3)).toBe(true);
    const restarted = new WebCommunity(storage, fakeRunner().runner, { now: () => now });
    expect(restarted.practice(alice).insights).toEqual(insights());
    expect(service.ratings().players).toEqual([]);
  });

  it('prioritizes retry, due and reinforcement in insights, skipping pending and interrupted checks', async () => {
    let now = clock;
    const { runner } = fakeRunner();
    const service = new WebCommunity(
      new WebStorage(),
      async (input, signal) =>
        input.source.includes('timeout') ? { timedOut: true, output: '', exitCode: 1 } : runner(input, signal),
      { now: () => now },
    );
    const insights = () => service.practice(alice).insights!;
    const problems = service.practice().problems;
    const send = (taskId: string, proof: string) => {
      now++;
      service.submitPractice(alice, { taskId, digest: problems.find(problem => problem.id === taskId)!.digest, proof });
    };
    send('P033', 'simp -- timeout');
    expect(insights().next?.taskId).not.toBe('P033');
    await service.settled();
    expect(insights().tracks[0]).toMatchObject({ attempted: 0, failures: 0, reviewing: 0, due: 0 });
    send('P045', 'simp');
    await service.settled();
    expect(insights().tracks[1]).toMatchObject({ attempted: 1, solved: 0, failures: 1, reviewing: 1, due: 1 });
    expect(insights().next).toEqual({ taskId: 'P045', reason: 'retry' });
    send('P045', 'trivial');
    expect(insights().next?.taskId).not.toBe('P045');
    await service.settled();
    send('P033', 'trivial');
    await service.settled();
    expect(insights().tracks[1]).toMatchObject({ attempted: 1, solved: 1, failures: 1, reviewing: 1, due: 0 });
    expect(insights().next).toEqual({ taskId: 'P046', reason: 'reinforce' });
    now += 86_400_000;
    expect(insights().next).toEqual({ taskId: 'P045', reason: 'due' });
    send('P033', 'simp');
    await service.settled();
    expect(insights().next).toEqual({ taskId: 'P033', reason: 'retry' });
    expect(insights().days.at(-1)).toMatchObject({ solved: 2, added: 0 });
    send('P033', 'trivial');
    expect(insights().next).toEqual({ taskId: 'P045', reason: 'due' });
    await service.settled();
  });

  it('keeps insights private and independent of featured submissions, withdrawals and author tests', async () => {
    const { community } = setup();
    const empty = community.practice(alice).insights!;
    const problem = await contribute(community);
    community.moderate(admin, problem.taskId, 'feature', { featured: true });
    community.submitPractice(alice, { ...problem, proof: 'simp' });
    community.submitPractice(bob, { ...problem, proof: 'simp' });
    await community.settled();
    expect(community.practice(alice).insights).toEqual(empty);
    expect(community.practice(bob).insights).toEqual(empty);
    community.submitPractice(bob, problem);
    await community.settled();
    expect(community.practice(bob).insights).toEqual(empty);
    community.moderate(admin, problem.taskId, 'withdraw', {});
    expect(community.practice(bob).insights).toEqual(empty);
    const { id: taskId, digest } = community.practice().problems[0]!;
    community.submitPractice(bob, { taskId, digest, proof: 'simp -- private' });
    await community.settled();
    expect(community.practice(alice).insights).toEqual(empty);
    expect(community.practice().insights).toBeUndefined();
    const route = {
      method: 'GET',
      path: '/api/community/practice',
      actor: bob,
      writable: false,
      body: async () => ({}),
    };
    const token = await handleCommunityRequest(community, { ...route, viaToken: true });
    expect(token.body).not.toHaveProperty('insights');
    const personal = community.practice(bob).insights;
    expect(personal?.next).toEqual({ taskId, reason: 'retry' });
    expect(JSON.stringify(personal)).not.toMatch(/private|\bsimp\b|digest|P1001|owner|[abc]{64}/u);
    await expect(handleCommunityRequest(community, route)).resolves.toMatchObject({ body: { insights: personal } });
  });

  it('schedules reviews by submission day at UTC+8 and reopens mastered problems without undoing solves', async () => {
    let now = Date.parse('2026-12-14T15:59:59.980Z');
    const storage = new WebStorage();
    const service = new WebCommunity(storage, fakeRunner().runner, { now: () => now });
    const { id: taskId, digest } = service.practice().problems[0]!;
    const send = (proof: string) => service.submitPractice(alice, { taskId, digest, proof });
    const review = () => service.practice(alice).review!.items[0];
    send('simp');
    await service.settled();
    expect(review()).toMatchObject({
      state: 'retry',
      failures: 1,
      completed: 0,
      lastFailure: { taskId, reason: 'simp made no progress' },
    });
    expect(review()?.lastFailure).toEqual(service.practice(alice).attempts[0]);
    now += 19;
    send('trivial');
    now++;
    await service.settled();
    expect(review()).toMatchObject({ state: 'due', nextDate: '2026-12-15', completed: 0 });
    send('trivial');
    await service.settled();
    expect(review()).toMatchObject({ state: 'scheduled', nextDate: '2026-12-18', completed: 1 });
    now += 86_400_000;
    send('trivial');
    await service.settled();
    expect(review()).toMatchObject({ state: 'scheduled', nextDate: '2026-12-18', completed: 1 });
    now += 2 * 86_400_000;
    expect(review()?.state).toBe('due');
    send('trivial');
    await service.settled();
    expect(review()).toMatchObject({ state: 'scheduled', nextDate: '2026-12-25', completed: 2 });
    now += 8 * 86_400_000;
    send('trivial');
    await service.settled();
    expect(review()).toMatchObject({ state: 'mastered', completed: 3 });
    expect(service.practice(alice).insights?.tracks[0]).toMatchObject({ reviewing: 0, due: 0, failures: 1 });
    expect(review()?.nextDate).toBeUndefined();
    const resumed = new WebCommunity(storage, fakeRunner().runner, { now: () => now });
    expect(resumed.practice(alice).review).toEqual(service.practice(alice).review);
    now++;
    resumed.submitPractice(alice, { taskId, digest, proof: 'simp' });
    await resumed.settled();
    expect(resumed.practice(alice).review?.items[0]).toMatchObject({ state: 'retry', failures: 2, completed: 0 });
    expect(resumed.practice(alice).problems[0]).toMatchObject({ solvers: 1, solved: true });
    expect(resumed.ratings().players).toEqual([]);
  });

  it('ranks private review work by failures and difficulty beyond the latest 50 submissions', async () => {
    let now = clock;
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    const problems = service.practice().problems;
    const send = async (taskId: string, proof: string) => {
      const { digest } = problems.find(problem => problem.id === taskId)!;
      now += 240_000;
      service.submitPractice(alice, { taskId, digest, proof });
      await service.settled();
    };
    for (const id of ['P057', 'P033', 'P060', 'P060']) await send(id, 'simp');
    for (let index = 0; index < 51; index++) await send('P034', 'trivial');
    const result = service.practice(alice);
    expect(result.attempts).toHaveLength(50);
    expect(result.rewards).toMatchObject({ xp: 30, recent: {}, progress: { first: 1, ten: 1 } });
    expect(result.rewards?.unlocked.first?.taskId).toBe('P034');
    expect(result.rewards?.retries).toContain('P033');
    expect(result.attempts.every(item => item.taskId === 'P034')).toBe(true);
    expect(result.insights?.days.at(-1)?.solved).toBe(1);
    expect(result.insights?.tracks[0]).toMatchObject({ attempted: 2, solved: 1, due: 1 });
    expect(result.insights?.next).toEqual({ taskId: 'P060', reason: 'retry' });
    expect(result.review?.items.map(item => item.lastFailure.taskId)).toEqual(['P060', 'P057', 'P033']);
    expect(result.review?.items[0]).toMatchObject({ failures: 2, lastFailure: { reason: 'simp made no progress' } });
    expect(JSON.stringify(result.review)).not.toMatch(/"source"|"owner"|"digest"|trivial/u);
    expect(service.practice(bob).review?.items).toEqual([]);
    expect(service.practice().review?.items).toEqual([]);
    const route = {
      method: 'GET',
      path: '/api/community/practice',
      actor: alice,
      writable: false,
      body: async () => ({}),
    };
    const token = await handleCommunityRequest(service, { ...route, viaToken: true });
    expect(JSON.stringify(token.body)).not.toContain('"review"');
    await expect(handleCommunityRequest(service, route)).resolves.toMatchObject({ body: { review: result.review } });
  });

  it('keeps interrupted checks, reference proofs, author tests and withdrawn goals out of review', async () => {
    const { runner } = fakeRunner();
    const service = new WebCommunity(new WebStorage(), async (input, signal) =>
      input.source.includes('timeout') ? { timedOut: true, output: '', exitCode: 1 } : runner(input, signal),
    );
    service.setProfile(alice, { handle: 'alice' });
    const problem = await contribute(service);
    service.submitPractice(alice, { ...problem, proof: 'simp' });
    service.submitPractice(bob, { ...problem, proof: 'simp -- timeout' });
    await service.settled();
    expect(service.practice(alice).review?.items).toEqual([]);
    expect(service.practice(bob).review?.items).toEqual([]);
    service.submitPractice(bob, { ...problem, proof: 'simp' });
    await service.settled();
    expect(service.practice(bob).review?.items).toMatchObject([{ state: 'retry', failures: 1 }]);
    service.moderate(alice, problem.taskId, 'withdraw', {});
    expect(service.practice(bob).review?.items).toEqual([]);
  });

  it('admits official failures after release but never virtual attempts into review', async () => {
    let now = clock;
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    const { id } = await round(service, now + 60_000);
    now += 60_000;
    const { id: taskId, digest } = service.contest(id, alice).problems[0]!;
    const attempt = { taskId, digest, proof: 'simp' };
    const insights = service.practice(alice).insights;
    service.submitContest(alice, id, attempt);
    await service.settled();
    expect(service.practice(alice).review?.items).toEqual([]);
    expect(service.practice(alice).insights).toEqual(insights);
    now += 3_600_000;
    const released = service.practice(alice).review;
    expect(released?.items).toMatchObject([{ failures: 1, lastFailure: { taskId } }]);
    service.startVirtual(alice, id, { confirmed: true });
    service.submitVirtual(alice, id, { ...attempt, proof: 'trivial' });
    await service.settled();
    expect(service.practice(alice).review).toEqual(released);
    expect(service.practice(alice).insights).toEqual(insights);
  });

  it('prioritizes failed work and then the same topic, skipping pending, solved and interrupted checks', async () => {
    let now = clock;
    const { runner } = fakeRunner();
    const service = new WebCommunity(
      new WebStorage(),
      async (input, signal) =>
        input.source.includes('timeout') ? { timedOut: true, output: '', exitCode: 1 } : runner(input, signal),
      { now: () => now },
    );
    const catalog = new Map(service.practice().problems.map(problem => [problem.id, problem]));
    const attempt = (taskId: string, proof: string) => {
      now++;
      const problem = catalog.get(taskId)!;
      service.submitPractice(alice, { taskId, proof, digest: problem.digest });
    };
    const next = () => service.practice(alice).training?.next;
    attempt('P045', 'simp');
    await service.settled();
    expect(next()).toEqual({ taskId: 'P045', reason: 'resume' });
    attempt('P035', 'simp -- timeout');
    await service.settled();
    expect(next()?.taskId).toBe('P045');
    attempt('P045', 'trivial');
    expect(next()?.taskId).not.toBe('P045');
    await service.settled();
    expect(next()).toEqual({ taskId: 'P046', reason: 'topic' });
    attempt('P045', 'simp');
    await service.settled();
    expect(next()?.taskId).toBe('P046');
    const track = service.practice().training!.tracks.find(row => row.id === 'numbertheory')!;
    for (const taskId of track.taskIds.slice(1)) {
      // Stay within the hourly practice quota while completing the entire track on the same day.
      now += 4 * 60_000;
      expect(next()).toEqual({ taskId, reason: 'topic' });
      attempt(taskId, 'trivial');
      await service.settled();
    }
    expect(next()).toEqual({ taskId: 'P033', reason: 'level' });
    expect(service.practice(bob).training?.stats?.streak).toBe(0);
    expect(service.practice(alice).training?.stats?.days.at(-1)?.solved).toBe(track.taskIds.length);
    expect(service.practice(alice).rewards?.progress).toMatchObject({ specialist: 5, ten: 10 });
    expect(service.ratings().players).toEqual([]);
  });

  it('rotates daily across the complete catalogue at UTC+8 midnight, crediting delayed checks to the submission day', async () => {
    let now = Date.parse('2026-12-14T15:59:59.990Z');
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    const challenge = () => service.practice(alice).training!;
    const solve = (taskId: string) => {
      const { digest } = service.practice().problems.find(item => item.id === taskId)!;
      service.submitPractice(alice, { taskId, digest, proof: 'trivial' });
    };
    const first = challenge();
    expect(first.date).toBe('2026-12-14');
    expect(first.daily).toBe(service.practice().training?.daily);
    solve(first.daily);
    await service.settled();
    expect(challenge().stats?.dailyCompleted).toBe(true);
    solve(first.daily);
    await service.settled();
    expect(challenge().stats?.days.at(-1)?.solved).toBe(1);
    const tomorrow = service.practice().problems.find(problem => problem.id !== first.daily)!;
    solve(tomorrow.id);
    now += 10;
    await service.settled();
    expect(challenge()).toMatchObject({ date: '2026-12-15', stats: { streak: 1, dailyCompleted: false } });
    expect(challenge().stats?.days.slice(-2)).toEqual([
      { date: '2026-12-14', solved: 2 },
      { date: '2026-12-15', solved: 0 },
    ]);
    const seen = new Set([first.daily]);
    solve(challenge().daily);
    await service.settled();
    expect(challenge().stats?.streak).toBe(2);
    expect(new WebCommunity(storage, runner, { now: () => now }).practice(alice).training).toEqual(challenge());
    const ids = service.practice().problems.map(problem => problem.id);
    expect(dailyPracticeId(now)).toBe(challenge().daily);
    for (let index = 1; index < ids.length; index++) {
      seen.add(dailyPracticeId(now));
      now += 86_400_000;
    }
    expect(seen).toEqual(new Set(ids));
    expect(challenge().daily).toBe(first.daily);
    expect(challenge().stats).toMatchObject({ dailyCompleted: false, streak: 0 });
    expect(challenge().stats?.days.map(day => day.solved)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    solve(first.daily);
    await service.settled();
    expect(challenge().stats).toMatchObject({ dailyCompleted: true, streak: 1 });
    expect(service.practice().problems.find(problem => problem.id === first.daily)?.solvers).toBe(1);
  });

  it('keeps member links stable and includes only public contributions, never raw profile or submission data', async () => {
    const { community, storage, runner } = setup();
    const id = community.practice(alice).memberId!;
    expect(id).toMatch(/^[a-f0-9]{24}$/u);
    expect(community.practice().memberId).toBeUndefined();
    expect(community.practice(admin).memberId).toBeUndefined();
    const { token } = community.issueToken(alice);
    const { taskId, digest } = await contribute(community);
    community.saveDraft(alice, { ...contribution, title: 'secret draft' });
    community.interact(alice, taskId, { action: 'post', kind: 'solution', digest, body: 'spoiler answer' });
    community.interact(alice, taskId, { action: 'bookmark', digest, enabled: true });
    expect(community.practice().problems.at(-1)?.contribution?.authorId).toBe(id);
    expect(community.memberProfile(id)).toEqual({
      id,
      name: 'alice',
      mine: false,
      published: [taskId],
      contributions: { published: 1, discussions: 0, solutions: 1, likes: 0 },
    });
    community.setProfile(alice, { handle: 'alice_new' });
    const replay = new WebCommunity(storage, runner);
    expect(replay.practice(alice).memberId).toBe(id);
    const publicView = replay.memberProfile(id, bob);
    expect(publicView).toMatchObject({ name: 'alice_new', mine: false, published: [taskId] });
    for (const hidden of [
      alice.key,
      bob.key,
      token,
      'tokenDigest',
      'spoiler answer',
      'secret draft',
      'private reference',
      'bookmarks',
      'drafts',
      'attempts',
      'review',
      'plan',
      'insights',
    ])
      expect(JSON.stringify(publicView)).not.toContain(hidden);
    replay.moderate(alice, taskId, 'withdraw', {});
    expect(replay.memberProfile(id)).toMatchObject({ published: [], contributions: { published: 0, solutions: 0 } });
  });

  it('keeps follows private, stable across renames and restarts, and idempotent in both directions', async () => {
    const { community, storage, runner } = setup();
    const id = community.practice(alice).memberId!;
    const path = `/api/community/members/${id}`;
    const read = {
      method: 'GET',
      path: '/api/community/following',
      actor: bob,
      writable: false,
      body: async () => ({}),
    };
    const write = {
      method: 'POST',
      path: `${path}/follow`,
      actor: bob,
      writable: true,
      body: async () => ({ following: true }),
    };
    for (const request of [read, write]) {
      await expect(handleCommunityRequest(community, { ...request, actor: undefined })).rejects.toMatchObject({
        status: 401,
      });
      await expect(handleCommunityRequest(community, { ...request, viaToken: true })).rejects.toMatchObject({
        status: 403,
      });
    }
    await expect(handleCommunityRequest(community, { ...write, writable: false })).rejects.toMatchObject({
      status: 503,
    });
    await expect(handleCommunityRequest(community, { ...write, actor: alice })).rejects.toMatchObject({ status: 400 });
    await expect(
      handleCommunityRequest(community, { ...write, path: `/api/community/members/${'0'.repeat(24)}/follow` }),
    ).rejects.toMatchObject({ status: 404 });
    for (const body of [{ following: 1 }, { following: true, owner: alice.key }, {}]) {
      await expect(handleCommunityRequest(community, { ...write, body: async () => body })).rejects.toMatchObject({
        status: 400,
      });
    }
    await handleCommunityRequest(community, write);
    await handleCommunityRequest(community, write);
    community.setProfile(alice, { handle: 'alice_new' });
    const replay = new WebCommunity(storage, runner);
    const empty = { members: [], activity: [], players: [] };
    expect((await handleCommunityRequest(replay, read)).body).toEqual({
      ...empty,
      members: [{ id, name: 'alice_new' }],
    });
    expect(replay.following(alice)).toEqual(empty);
    expect(replay.following(admin)).toEqual(empty);
    expect(replay.memberProfile(id, bob).following).toBe(true);
    expect(replay.memberProfile(id, admin).following).toBe(false);
    expect(replay.memberProfile(id)).not.toHaveProperty('following');
    expect((await handleCommunityRequest(replay, { ...read, path, viaToken: true })).body).not.toHaveProperty(
      'following',
    );
    replay.setFollowing(bob, id, { following: false });
    replay.setFollowing(bob, id, { following: false });
    expect(replay.following(bob)).toEqual(empty);
  });

  it('projects only current publications and root solution links, without replies, private work or deleted content', async () => {
    const { community } = setup();
    const authorId = community.practice(alice).memberId!;
    community.setFollowing(bob, authorId, { following: true });
    const { taskId, digest } = await contribute(community);
    community.saveDraft(alice, { ...contribution, title: 'Private draft' });
    const post = { action: 'post', kind: 'solution', digest, body: 'Private answer' };
    const feed = () => community.following(bob).activity;
    const publication = { kind: 'problem', taskId, authorId, createdAt: new Date(clock).toISOString() };
    clock += 1000;
    community.interact(alice, taskId, post);
    const postId = community.discussion(taskId).posts[0]!.id;
    community.interact(alice, taskId, { ...post, parentId: postId });
    community.interact(alice, taskId, { ...post, kind: 'discussion' });
    expect(feed()).toEqual([
      { kind: 'solution', taskId, authorId, postId, createdAt: new Date(clock).toISOString() },
      publication,
    ]);
    community.interact(alice, taskId, { action: 'delete', digest, id: postId });
    expect(feed()).toEqual([publication]);
    community.interact(alice, taskId, post);
    community.moderate(alice, taskId, 'withdraw', {});
    expect(feed()).toEqual([]);
  });

  it('ranks the viewer and followed players locally, preserves ties and only shows settled results of others', async () => {
    let now = clock;
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    const other = { key: 'd'.repeat(64) };
    service.setProfile(admin, { handle: 'host' });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    service.setProfile(other, { handle: 'other' });
    const authorId = service.practice(alice).memberId!;
    service.setFollowing(bob, authorId, { following: true });
    service.setFollowing(bob, service.practice(admin).memberId!, { following: true });
    const contest = await ratedRound(service, now + 1000, 51);
    now += 1000;
    contest.send(other);
    contest.send(alice, 'wrong');
    contest.send(bob, 'wrong');
    await service.settled();
    expect(service.following(bob)).toMatchObject({ players: [], activity: [] });
    now += 900000;
    const result = service.following(bob);
    expect(result.members).toHaveLength(2);
    expect(result.players).toMatchObject([
      { name: 'alice', rank: 1, mine: false },
      { name: 'bob', rank: 1, mine: true },
    ]);
    expect(result.activity.filter(event => event.kind === 'contest')).toMatchObject([
      { authorId, contest: { id: contest.id, rank: 2, participants: 3, delta: -16, after: 1184 } },
    ]);
    expect(service.ratings().players.map(player => player.rank)).toEqual([1, 2, 2]);
    service.setFollowing(bob, authorId, { following: false });
    expect(service.following(bob).players).toMatchObject([{ name: 'bob', rank: 1 }]);
    expect(service.following(bob).activity.every(item => item.authorId !== authorId)).toBe(true);
  });

  it('requires the owner to opt in before sharing current training solves and allows revoking visibility', async () => {
    const { community, storage, runner } = setup();
    const { memberId: id, problems } = community.practice(alice);
    const path = `/api/community/members/${id}`;
    const get = { method: 'GET', path, writable: false, body: async () => ({}) };
    const request = {
      method: 'POST',
      path: `${path}/visibility`,
      actor: alice,
      writable: true,
      body: async () => ({ showSolved: true }),
    };
    await expect(
      handleCommunityRequest(community, { ...get, path: `/api/community/members/${'0'.repeat(24)}` }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(handleCommunityRequest(community, { ...request, actor: undefined })).rejects.toMatchObject({
      status: 401,
    });
    for (const other of [{ actor: bob }, { actor: admin }, { viaToken: true }])
      await expect(handleCommunityRequest(community, { ...request, ...other })).rejects.toMatchObject({ status: 403 });
    await expect(handleCommunityRequest(community, { ...request, writable: false })).rejects.toMatchObject({
      status: 503,
    });
    for (const body of [{ showSolved: 'yes' }, { showSolved: true, owner: bob.key }, {}])
      await expect(handleCommunityRequest(community, { ...request, body: async () => body })).rejects.toMatchObject({
        status: 400,
      });
    const task = await contribute(community, bob);
    community.submitPractice(alice, task);
    await community.settled();
    for (const problem of [problems[0]!, problems[0]!, problems[1]!, problems[2]!]) {
      community.submitPractice(alice, {
        taskId: problem.id,
        digest: problem.digest,
        proof: problem.id === 'P034' ? 'simp' : 'trivial',
      });
      await community.settled();
    }
    expect(community.memberProfile(id!, alice).solved).toBeUndefined();
    expect(community.standings().all[0]?.playerId).toEqual(id);
    const token = community.issueToken(alice).token;
    await expect(handleCommunityRequest(community, request)).resolves.toMatchObject({
      body: { mine: true, solved: ['P033', 'P035'] },
    });
    expect(community.actorForToken(token)).toEqual(alice);
    const replay = new WebCommunity(storage, runner);
    await expect(handleCommunityRequest(replay, get)).resolves.toMatchObject({
      body: { mine: false, solved: ['P033', 'P035'] },
    });
    await expect(handleCommunityRequest(replay, { ...get, actor: alice, viaToken: true })).resolves.toMatchObject({
      body: { mine: false, solved: ['P033', 'P035'] },
    });
    await handleCommunityRequest(replay, { ...request, body: async () => ({ showSolved: false }) });
    expect(replay.memberProfile(id!)).not.toHaveProperty('solved');
    expect(replay.practice(alice).problems[0]?.solved).toBe(true);
    expect(replay.ratings().players).toEqual([]);
  });

  it('builds a public seven-day feed without private or spoiler content, grouping contributors by problem', async () => {
    let now = clock;
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    service.saveDraft(alice, { ...contribution, title: 'hidden title' });
    expect(service.home()).toEqual({ activity: [], hot: [], contributors: [], contests: [] });
    const problem = await contribute(service);
    const { taskId, digest } = problem;
    service.submitPractice(alice, problem);
    service.submitPractice(bob, { ...problem, proof: 'trivial -- secret attempt' });
    await service.settled();
    now++;
    const solution = { action: 'post', kind: 'solution', digest, body: 'spoiler solution' };
    const root = service.interact(alice, taskId, solution).posts[0]!;
    now++;
    service.interact(bob, taskId, { ...solution, parentId: root.id, body: 'spoiler reply' });
    service.interact(bob, taskId, { action: 'report', id: root.id, digest });
    service.interact(bob, taskId, { action: 'bookmark', digest, enabled: true });
    service.setProfile(bob, { handle: 'robert' });
    const route = { method: 'GET', path: '/api/community/practice/home', writable: false, body: async () => ({}) };
    const home = service.home();
    for (const actor of [undefined, admin, bob]) {
      await expect(handleCommunityRequest(service, { ...route, actor })).resolves.toEqual({ status: 200, body: home });
    }
    expect(home).toMatchObject({
      activity: [
        { kind: 'solution', reply: true, author: 'robert' },
        { kind: 'solution', postId: root.id, reply: false, author: 'alice' },
        { kind: 'problem', taskId, author: 'alice' },
      ],
      contributors: [
        { name: 'alice', problems: 1 },
        { name: 'robert', problems: 1 },
      ],
      hot: [{ taskId, solvers: 1 }],
    });
    for (const text of [
      alice.key,
      bob.key,
      'hidden title',
      'private reference',
      'secret attempt',
      'spoiler',
      'report',
      'bookmark',
      'digest',
    ])
      expect(JSON.stringify(home)).not.toContain(text);
    now = clock + 7 * 86_400_000;
    expect(service.home().hot).toHaveLength(1);
    now++;
    service.submitPractice(bob, problem);
    await service.settled();
    expect(service.home().activity).toHaveLength(2);
    expect(service.home().hot).toEqual([]);
    service.interact(alice, taskId, { action: 'delete', digest, id: root.id });
    expect(service.home().activity).toMatchObject([{ reply: true }]);
    service.moderate(alice, taskId, 'withdraw', {});
    expect(service.home()).toEqual({ activity: [], hot: [], contributors: [], contests: [] });
  });

  it('ranks public contributors once per problem across posts, replies and publications', async () => {
    let now = clock;
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    service.setProfile(admin, { handle: 'charlie' });
    const route = {
      method: 'GET',
      path: '/api/community/practice/contributors',
      writable: false,
      body: async () => ({}),
    };
    service.saveDraft(bob, contribution);
    const empty = { all: [], week: [] };
    expect(service.contributors()).toEqual({
      ...empty,
      liked: empty,
      solutions: empty,
      discussions: empty,
      published: empty,
    });
    const { taskId, digest } = await contribute(service);
    const featured = service.practice().problems[0]!;
    const solution = { action: 'post', kind: 'solution', digest, body: 'solution text' };
    const root = service.interact(alice, taskId, solution).posts[0]!;
    now += 1;
    for (const body of ['question', 'another reply']) {
      service.interact(bob, taskId, { ...solution, parentId: root.id, body });
    }
    service.interact(admin, taskId, { action: 'like', id: root.id, enabled: true, digest });
    const discussion = { action: 'post', kind: 'discussion', digest: featured.digest, body: 'public discussion' };
    service.interact(admin, featured.id, discussion);
    service.interact(alice, featured.id, discussion);
    service.setProfile(bob, { handle: 'robert' });
    const board = service.contributors(bob);
    expect(board.week).toEqual(board.all);
    expect(board.week).toEqual([
      {
        name: 'alice',
        rank: 1,
        problems: 2,
        published: 1,
        solutions: 1,
        discussions: 1,
        mine: false,
        playerId: service.practice(alice).memberId,
      },
      {
        name: 'charlie',
        rank: 2,
        problems: 1,
        published: 0,
        solutions: 0,
        discussions: 1,
        mine: false,
        playerId: service.practice(admin).memberId,
      },
      {
        name: 'robert',
        rank: 2,
        problems: 1,
        published: 0,
        solutions: 0,
        discussions: 1,
        mine: true,
        ahead: { rank: 1, problems: 2 },
        playerId: service.practice(bob).memberId,
      },
    ]);
    expect(board.solutions.week).toMatchObject([
      { name: 'alice', rank: 1, problems: 1, latest: { taskId, postId: root.id } },
    ]);
    expect(board.published.week).toMatchObject([{ name: 'alice', rank: 1, problems: 1, latest: { taskId } }]);
    expect(board.discussions.week).toMatchObject([
      { name: 'alice', rank: 1, problems: 1 },
      { name: 'charlie', rank: 1, problems: 1 },
      { name: 'robert', rank: 1, problems: 1, mine: true },
    ]);
    expect(board.discussions.week[2]?.ahead).toBeUndefined();
    expect(service.home().contributors).toEqual(board.week.map(({ name, problems }) => ({ name, problems })));
    await expect(handleCommunityRequest(service, { ...route, actor: bob })).resolves.toEqual({
      status: 200,
      body: board,
    });
    for (const viewer of [{}, { actor: bob, viaToken: true }]) {
      await expect(handleCommunityRequest(service, { ...route, ...viewer })).resolves.toEqual({
        status: 200,
        body: service.contributors(),
      });
    }
    expect(service.contributors().all.every(row => !row.mine)).toBe(true);
    expect(new WebCommunity(storage, runner, { now: () => now }).contributors(bob)).toEqual(board);
    const publicBoards = service.contributors();
    now = clock + 7 * 86_400_000;
    expect(service.contributors()).toEqual(publicBoards);
    expect(service.contributors(bob).solutions.next?.week).toEqual({ kind: 'challenge', taskId: dailyPracticeId(now) });
    now++;
    expect(service.contributors().week).toMatchObject([
      { name: 'alice', rank: 1, problems: 1, published: 0, solutions: 0 },
      { name: 'charlie', rank: 1, problems: 1 },
      { name: 'robert', rank: 1, problems: 1 },
    ]);
    const later = service.contributors(bob);
    expect(later.all).toEqual(board.all);
    expect(later.published.week).toEqual([]);
    expect(later.solutions.week).toEqual([]);
    expect(later.solutions.all).toEqual(board.solutions.all);
    expect(later.discussions.week).toEqual(board.discussions.week);
    service.interact(alice, taskId, { action: 'delete', digest, id: root.id });
    expect(service.contributors().solutions.all).toEqual([]);
    expect(service.contributors().all).toMatchObject([
      { name: 'alice', solutions: 0, problems: 2 },
      { name: 'charlie' },
      { name: 'robert', discussions: 1 },
    ]);
    service.moderate(alice, taskId, 'withdraw', {});
    expect(service.contributors().published.all).toEqual([]);
    expect(service.contributors().all).toMatchObject([
      { name: 'alice', problems: 1 },
      { name: 'charlie', problems: 1 },
    ]);
    now++;
    expect(service.contributors().week).toEqual([]);
  });

  it('pages distinct public problems with the latest link per category and no post bodies', async () => {
    let now = clock;
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    const { taskId, digest } = await contribute(service);
    const { memberId, problems } = service.practice(alice);
    const post = { action: 'post', digest, kind: 'solution', body: 'private until opened' };
    const solution = service.interact(alice, taskId, post).posts[0]!;
    now += 7 * 86_400_000 + 1;
    for (const problem of problems.slice(0, 5)) {
      service.interact(alice, problem.id, { ...post, digest: problem.digest, kind: 'discussion' });
      now++;
    }
    const reply = { ...post, parentId: solution.id };
    const first = service.interact(alice, taskId, reply).posts.at(-1)!;
    now++;
    const latest = service.interact(alice, taskId, reply).posts.at(-1)!;
    const path = `/api/community/practice/contributors/${memberId}`;
    const request = { method: 'GET', path: `${path}/week/1`, writable: false, body: async () => ({}) };
    const weekly = service.contributorDetails(memberId!, 'week', 1);
    expect(weekly.items).toHaveLength(5);
    expect(weekly.pages).toBe(2);
    const item = { taskId, createdAt: latest.createdAt, discussions: latest.id };
    expect(weekly.items[0]).toEqual(item);
    expect(JSON.stringify(weekly)).not.toContain(post.body);
    expect(JSON.stringify(weekly)).not.toContain(alice.key);
    await expect(handleCommunityRequest(service, request)).resolves.toEqual({ status: 200, body: weekly });
    expect(service.contributorDetails(memberId!, 'all', 1).items[0]).toEqual({
      ...item,
      published: true,
      solutions: solution.id,
    });
    const last = service.contributorDetails(memberId!, 'week', 2);
    expect(last.items.map(row => row.taskId)).toEqual([problems[0]!.id]);
    expect(new Set([...weekly.items, ...last.items].map(row => row.taskId)).size).toBe(6);
    service.interact(alice, taskId, { action: 'delete', digest, id: latest.id });
    expect(service.contributorDetails(memberId!, 'week', 1).items[0]?.discussions).toBe(first.id);
    service.moderate(alice, taskId, 'withdraw', {});
    const current = service.contributorDetails(memberId!, 'all', 2);
    expect(current).toMatchObject({ page: 1, pages: 1 });
    expect(current.items.some(row => row.taskId === taskId)).toBe(false);
  });

  it('filters contribution details before grouping problems and picks the latest entry in that category', async () => {
    let now = clock;
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    const { taskId, digest } = await contribute(service);
    const { memberId, problems } = service.practice(alice);
    const post = { action: 'post', digest, kind: 'solution', body: 'A second proof' };
    const root = service.interact(alice, taskId, post).posts[0]!;
    now++;
    const latest = service.interact(alice, taskId, post).posts.at(-1)!;
    for (const problem of problems.slice(0, 5)) {
      now++;
      service.interact(alice, problem.id, { ...post, digest: problem.digest, kind: 'discussion' });
    }
    now++;
    const reply = service.interact(alice, taskId, { ...post, parentId: root.id }).posts.at(-1)!;
    const board = service.contributors();
    expect(board.solutions.all).toMatchObject([{ problems: 1, latest: { taskId, postId: latest.id } }]);
    expect(board.discussions.all).toMatchObject([{ problems: 6, latest: { taskId, postId: reply.id } }]);
    const read = (path: string) =>
      handleCommunityRequest(service, {
        method: 'GET',
        path: `/api/community/practice/contributors/${memberId}/all/${path}`,
        writable: false,
        body: async () => ({}),
      });
    await expect(read('1/solutions')).resolves.toEqual({
      status: 200,
      body: { page: 1, pages: 1, items: [{ taskId, createdAt: latest.createdAt, solutions: latest.id }] },
    });
    await expect(read('1/published')).resolves.toEqual({
      status: 200,
      body: { page: 1, pages: 1, items: [{ taskId, createdAt: root.createdAt, published: true }] },
    });
    await expect(read('2/discussions')).resolves.toMatchObject({
      status: 200,
      body: { page: 2, pages: 2, items: [{ taskId: problems[0]!.id }] },
    });
    expect(service.contributorDetails(memberId!, 'all', 1, 'discussions').items[0]).toEqual({
      taskId,
      createdAt: reply.createdAt,
      discussions: reply.id,
    });
    service.interact(alice, taskId, { action: 'delete', digest, id: latest.id });
    expect(service.contributors().solutions.all[0]?.latest?.postId).toBe(root.id);
  });

  it('suggests missing solutions and unanswered discussions only for an eligible viewer and period', async () => {
    let now = clock;
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    const exercise = await contribute(service);
    const { taskId, digest } = exercise;
    const post = { action: 'post', digest, kind: 'discussion', body: 'How does this case work?' };
    const publication = service.interact(alice, taskId, post);
    expect(publication.weeklyCredit).toBe('counted');
    const root = publication.posts[0]!;
    const answer = { kind: 'reply', taskId, postId: root.id };
    expect(service.contributors().next).toBeUndefined();
    const challenge = { kind: 'challenge', taskId: dailyPracticeId(now) };
    expect(service.contributors(alice).next?.week).toEqual(challenge);
    expect(service.contributors(bob).next).toEqual({ week: answer, all: answer });
    const response = service.interact(bob, taskId, { ...post, parentId: root.id });
    expect(response.weeklyCredit).toBe('new');
    const reply = response.posts.find(item => item.parentId === root.id)!;
    expect(service.contributors(admin).next?.all).toEqual(challenge);
    service.interact(bob, taskId, { action: 'delete', digest, id: reply.id });
    expect(service.contributors(admin).next?.all).toEqual(answer);
    service.submitPractice(bob, exercise);
    await service.settled();
    const target = { kind: 'solution', taskId };
    const suggestions = service.contributors(bob);
    expect(suggestions.next).toEqual({ week: target, all: target });
    expect(suggestions.discussions.next).toEqual({ week: answer, all: answer });
    expect(suggestions.solutions.next).toEqual({ week: target, all: target });
    const request = {
      method: 'GET',
      path: '/api/community/practice/contributors',
      writable: false,
      body: async () => ({}),
      actor: bob,
      viaToken: true,
    };
    await expect(handleCommunityRequest(service, request)).resolves.toEqual({
      status: 200,
      body: service.contributors(),
    });
    expect(service.interact(bob, taskId, post).weeklyCredit).toBe('new');
    const afterDiscussion = service.contributors(bob);
    expect(afterDiscussion.next?.week).toEqual(challenge);
    expect(afterDiscussion.solutions.next?.week).toEqual(target);
    expect(afterDiscussion.discussions.next?.week).toBeUndefined();
    now += 7 * 86_400_000;
    expect(service.interact(bob, taskId, post).weeklyCredit).toBe('counted');
    now += 7 * 86_400_000 + 1;
    expect(service.contributors(bob).next?.all?.kind).toBe('challenge');
    expect(service.contributors(bob).discussions.next).toEqual({ week: answer, all: undefined });
    expect(service.contributors(bob).next?.week).toEqual(target);
    expect(service.contributors(alice).next?.week).toEqual(target);
    expect(service.interact(alice, taskId, { ...post, kind: 'solution' }).weeklyCredit).toBe('new');
    expect(service.contributors(bob).next?.week).toEqual(answer);
    service.moderate(alice, taskId, 'withdraw', {});
    expect(service.contributors(bob).next?.week).toEqual({ kind: 'challenge', taskId: dailyPracticeId(now) });
  });

  it('ranks distinct problems with live peer likes and links to the most liked post per category', async () => {
    let now = clock;
    const storage = new WebStorage();
    const { runner } = fakeRunner();
    const service = new WebCommunity(storage, runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    const { taskId, digest } = await contribute(service);
    const { memberId, problems } = service.practice(alice);
    const post = { action: 'post', digest, kind: 'solution', body: 'A public explanation' };
    const solution = service.interact(alice, taskId, post).posts[0]!;
    const like = (id: string, actor = bob, enabled = true) =>
      service.interact(actor, taskId, { action: 'like', id, enabled, digest });
    like(solution.id);
    like(solution.id, admin);
    now++;
    const second = service.interact(alice, taskId, post).posts.at(-1)!;
    like(second.id);
    now++;
    const reply = service.interact(alice, taskId, { ...post, parentId: solution.id }).posts.at(-1)!;
    like(reply.id);
    now++;
    service.interact(alice, taskId, { ...post, kind: 'discussion' });
    const other = problems[0]!;
    service.interact(alice, other.id, { ...post, digest: other.digest, kind: 'discussion' });
    const board = service.contributors(alice);
    expect(board.week[0]?.problems).toBe(2);
    expect(board.liked.week).toEqual([
      {
        name: 'alice',
        mine: true,
        rank: 1,
        playerId: memberId,
        problems: 1,
        supporters: 2,
        published: 0,
        discussions: 1,
        solutions: 1,
      },
    ]);
    const route = {
      method: 'GET',
      path: `/api/community/practice/contributors/${memberId}/week/1/liked`,
      writable: false,
      body: async () => ({}),
    };
    await expect(handleCommunityRequest(service, route)).resolves.toEqual({
      status: 200,
      body: {
        page: 1,
        pages: 1,
        items: [
          {
            taskId,
            createdAt: reply.createdAt,
            solutions: solution.id,
            discussions: reply.id,
            likes: { solutions: 2, discussions: 1 },
          },
        ],
      },
    });
    expect(JSON.stringify(service.contributors())).not.toContain(bob.key);
    expect(service.contributorDetails(memberId!, 'week', 1).items.find(item => item.taskId === taskId)?.solutions).toBe(
      second.id,
    );
    like(solution.id, admin, false);
    expect(service.contributorDetails(memberId!, 'week', 1, 'liked').items[0]?.solutions).toBe(second.id);
    expect(service.contributors().liked.week[0]?.supporters).toBe(1);
    expect(new WebCommunity(storage, runner, { now: () => now }).contributors()).toEqual(service.contributors());
    now = clock + 7 * 86_400_000 + 2;
    like(solution.id, admin);
    expect(service.contributors().liked.week[0]).toMatchObject({ solutions: 0, discussions: 1, supporters: 1 });
    expect(service.contributors().liked.all[0]).toMatchObject({ solutions: 1, discussions: 1, supporters: 2 });
    service.interact(alice, taskId, { action: 'delete', id: reply.id, digest });
    expect(service.contributors().liked.week).toEqual([]);
    expect(service.contributorDetails(memberId!, 'week', 1, 'liked').items).toEqual([]);
    service.moderate(alice, taskId, 'withdraw', {});
    expect(service.contributors().liked.all).toEqual([]);
  });

  it('rewards a new category on an already counted problem only once, with the matching weekly rank', async () => {
    const { community } = setup();
    const exercise = await contribute(community);
    const { taskId, digest } = exercise;
    const post = { action: 'post', digest, kind: 'solution', body: 'A public explanation' };
    const solution = community.interact(alice, taskId, post);
    expect(solution.weeklyCredit).toBe('counted');
    expect(solution.weeklyRank).toBeUndefined();
    expect(solution.weeklyCategoryRank).toEqual({ category: 'solutions', rank: 1, problems: 1 });
    expect(community.interact(alice, taskId, post).weeklyCategoryRank).toBeUndefined();
    const reply = { ...post, parentId: solution.posts[0]!.id };
    expect(community.interact(alice, taskId, reply).weeklyCategoryRank).toEqual({
      category: 'discussions',
      rank: 1,
      problems: 1,
    });
    expect(community.interact(alice, taskId, { ...post, kind: 'discussion' }).weeklyCategoryRank).toBeUndefined();
    community.interact(bob, taskId, reply);
    community.submitPractice(bob, exercise);
    await community.settled();
    const afterReply = community.interact(bob, taskId, post);
    expect(afterReply.weeklyCategoryRank).toEqual({ category: 'solutions', rank: 1, problems: 1 });
    expect(community.contributors(bob).solutions.week.find(row => row.mine)).toMatchObject({ rank: 1, problems: 1 });
  });

  it('reports first entry, a climb across a tie and a steady rank for a new public problem', () => {
    const { community } = setup();
    community.setProfile(admin, { handle: 'third' });
    const problems = community.practice().problems;
    const post = (actor: typeof alice, index: number) => {
      const { id, digest } = problems[index]!;
      return community.interact(actor, id, {
        action: 'post',
        kind: 'discussion',
        digest,
        body: 'What about the converse?',
      });
    };
    for (const actor of [alice, admin]) {
      post(actor, 0);
      post(actor, 1);
    }
    expect(post(bob, 0).weeklyRank).toEqual({ rank: 3, problems: 1 });
    expect(post(bob, 0).weeklyRank).toBeUndefined();
    expect(post(bob, 1).weeklyRank).toEqual({ previous: 3, rank: 1, problems: 2 });
    expect(post(bob, 2).weeklyRank).toEqual({ previous: 1, rank: 1, problems: 3 });
    expect(community.contributors(bob).week[0]).toMatchObject({ mine: true, problems: 3, rank: 1 });
  });

  it('keeps ties and the viewer beyond the first fifty contributor places and ranks other categories independently', async () => {
    const { community } = setup();
    const [first, second, third] = community.practice().problems;
    const discuss = (actor: typeof alice, problem: NonNullable<typeof first>) =>
      community.interact(actor, problem.id, {
        action: 'post',
        kind: 'discussion',
        digest: problem.digest,
        body: 'Can the bound be improved?',
      });
    for (let i = 0; i < 51; i++) {
      const actor = { key: i.toString(16).padStart(64, '0') };
      community.setProfile(actor, { handle: `author${i}` });
      discuss(actor, first!);
      discuss(actor, second!);
      discuss(actor, third!);
    }
    discuss(bob, first!);
    discuss(bob, second!);
    discuss(alice, first!);
    expect(community.contributors().week).toHaveLength(51);
    expect(community.contributors(alice).week.at(-1)).toMatchObject({
      name: 'alice',
      rank: 53,
      mine: true,
      problems: 1,
      ahead: { rank: 52, problems: 2 },
    });
    const { taskId } = await contribute(community);
    const board = community.contributors(alice);
    expect(community.contributors().week.some(row => row.name === 'alice')).toBe(false);
    expect(board.published.week).toMatchObject([{ name: 'alice', rank: 1, problems: 1, latest: { taskId } }]);
    expect(board.discussions.week.at(-1)).toMatchObject({
      name: 'alice',
      rank: 53,
      mine: true,
      problems: 1,
      ahead: { rank: 52, problems: 2 },
    });
    expect(community.home().contributors).toHaveLength(5);
  });

  it('limits each feed category independently and orders ties consistently across restarts', async () => {
    const { community, storage, runner } = setup();
    const { taskId, digest } = await contribute(community);
    const post = { action: 'post', kind: 'discussion', body: 'question', digest };
    for (let index = 0; index < 11; index++) community.interact(bob, taskId, post);
    const home = community.home();
    expect(home.activity.filter(item => item.kind === 'discussion')).toHaveLength(10);
    expect(home.activity).toHaveLength(11);
    expect(new WebCommunity(storage, runner, { now: () => clock }).home()).toEqual(home);
  });

  it('persists private notification reads, ignores self replies and deduplicates likes including undo', async () => {
    const { community, storage, runner } = setup();
    const { taskId, digest } = await contribute(community);
    const post = { action: 'post', kind: 'solution', body: 'spoiler', digest };
    const { id } = community.interact(alice, taskId, post).posts[0]!;
    const reply = { ...post, parentId: id, body: 'reply text' };
    community.interact(alice, taskId, reply);
    const like = { action: 'like', id, digest, enabled: true };
    community.interact(bob, taskId, like);
    community.interact(bob, taskId, like);
    const first = community.notifications(alice);
    expect(first).toMatchObject({
      unread: 1,
      items: [{ kind: 'like', postId: id, postKind: 'solution', read: false }],
    });
    const ids = first.items.map(item => item.id);
    const replyId = community.interact(bob, taskId, reply).posts.find(item => item.author === 'bob')!.id;
    const route = {
      method: 'POST',
      path: '/api/community/practice/notifications',
      writable: true,
      body: async () => ({ ids }),
    };
    await expect(handleCommunityRequest(community, { ...route, actor: bob })).resolves.toMatchObject({
      body: { unread: 0, items: [] },
    });
    expect(community.notifications(alice).unread).toBe(2);
    await expect(handleCommunityRequest(community, { ...route, actor: alice })).resolves.toMatchObject({
      body: { unread: 1 },
    });
    const resumed = new WebCommunity(storage, runner, { now: () => clock });
    resumed.setProfile(bob, { handle: 'robert' });
    const inbox = resumed.notifications(alice);
    expect(inbox).toMatchObject({
      unread: 1,
      items: [
        { kind: 'reply', postId: replyId, author: 'robert', read: false },
        { kind: 'like', postId: id, author: 'robert', read: true },
      ],
    });
    for (const text of [alice.key, bob.key, 'spoiler', 'reply text', 'private reference', digest])
      expect(JSON.stringify(inbox)).not.toContain(text);
    resumed.interact(bob, taskId, { ...like, enabled: false });
    expect(resumed.notifications(alice).items).toHaveLength(1);
    resumed.interact(bob, taskId, like);
    expect(resumed.notifications(alice)).toEqual(inbox);
    expect(
      resumed.notifications(
        alice,
        inbox.items.map(item => item.id),
      ).unread,
    ).toBe(0);
    resumed.interact(bob, taskId, { action: 'delete', id: replyId, digest });
    expect(resumed.notifications(alice).items).toHaveLength(1);
    resumed.interact(bob, taskId, reply);
    resumed.interact(alice, taskId, { action: 'delete', id, digest });
    expect(resumed.notifications(alice)).toEqual({ items: [], unread: 0 });
    const another = resumed.interact(alice, taskId, post).posts.find(item => item.body && !item.parentId)!;
    resumed.interact(bob, taskId, { ...like, id: another.id });
    expect(resumed.notifications(alice).unread).toBe(1);
    resumed.moderate(alice, taskId, 'withdraw', {});
    expect(resumed.notifications(alice)).toEqual({ items: [], unread: 0 });
  });

  it('restricts the inbox to its browser session and only accepts explicit read IDs', async () => {
    const { community } = setup();
    const route = {
      method: 'POST',
      path: '/api/community/practice/notifications',
      writable: true,
      body: async () => ({ all: true }),
    };
    for (const method of ['GET', 'POST']) {
      await expect(handleCommunityRequest(community, { ...route, method })).rejects.toMatchObject({ status: 401 });
      await expect(
        handleCommunityRequest(community, { ...route, method, actor: admin, viaToken: true }),
      ).rejects.toMatchObject({ status: 403 });
    }
    await expect(handleCommunityRequest(community, { ...route, actor: alice })).rejects.toMatchObject({ status: 400 });
    await expect(handleCommunityRequest(community, { ...route, actor: alice, writable: false })).rejects.toMatchObject({
      status: 503,
    });
    await expect(
      handleCommunityRequest(community, { ...route, method: 'GET', actor: alice, writable: false }),
    ).resolves.toMatchObject({ status: 200 });
  });

  it('keeps discussion separate from proofs and restricts solutions to the author and solvers', async () => {
    const { community, storage, runner } = setup();
    const { taskId, digest } = await contribute(community);
    const solution = { action: 'post', kind: 'solution', digest, body: 'Check all six residues.' };
    expect(() => community.interact(bob, taskId, solution)).toThrow(/出题人/u);
    expect(() => community.interact(alice, taskId, { ...solution, digest: 'old' })).toThrow(/版本/u);
    expect(() => community.interact(alice, taskId, { ...solution, body: ' ' })).toThrow(/无效/u);
    expect(() => community.interact(alice, taskId, { ...solution, body: 'x'.repeat(6001) })).toThrow(/无效/u);
    const root = community.interact(alice, taskId, solution).posts[0]!;
    const reply = { ...solution, parentId: root.id, body: 'Thank you.' };
    expect(() => community.interact(bob, taskId, { ...reply, kind: 'discussion' })).toThrow(/原帖/u);
    const child = community.interact(bob, taskId, reply).posts.find(item => item.parentId)!;
    expect(() => community.interact(alice, taskId, { ...reply, parentId: child.id })).toThrow(/原帖/u);
    community.submitPractice(bob, { taskId, digest, proof: 'trivial -- my secret proof' });
    await community.settled();
    community.interact(bob, taskId, { ...solution, body: 'Another approach.' });
    const resumed = new WebCommunity(storage, runner);
    expect(resumed.library(bob).counts).toEqual({ published: 0, solutions: 1, discussions: 1, likes: 0 });
    const publicThread = resumed.discussion(taskId);
    expect(publicThread.posts).toHaveLength(3);
    for (const text of [alice.key, bob.key, 'private reference', 'my secret proof', 'theorem solution'])
      expect(JSON.stringify(publicThread)).not.toContain(text);
    expect(resumed.ratings().players).toEqual([]);
    expect(resumed.overview().activity).toEqual([]);
    expect(resumed.practice().problems.at(-1)?.solvers).toBe(1);
  });

  it('deduplicates reactions and private saves, retains replies on removal and hides withdrawn threads', async () => {
    const { community } = setup();
    const { taskId, digest } = await contribute(community);
    const post = { action: 'post', kind: 'discussion', body: 'A question', digest };
    const { id } = community.interact(bob, taskId, post).posts[0]!;
    const like = { action: 'like', id, digest, enabled: true };
    const mark = { action: 'bookmark', digest, enabled: true };
    expect(() => community.interact(bob, taskId, like)).toThrow(/自己/u);
    for (let index = 0; index < 2; index++) {
      community.interact(alice, taskId, like);
      community.interact(alice, taskId, mark);
      community.interact(alice, taskId, { action: 'report', id, digest });
    }
    expect(community.library(bob)).toMatchObject({ bookmarks: [], counts: { likes: 1, discussions: 1 } });
    expect(community.library(alice).bookmarks).toEqual([taskId]);
    expect(community.discussion(taskId).bookmarked).toBe(false);
    expect(community.discussion(taskId, bob).posts[0]?.reports).toBeUndefined();
    expect(community.discussion(taskId, admin).posts[0]?.reports).toBe(1);
    community.setProfile(bob, { handle: 'renamed' });
    expect(community.discussion(taskId).posts[0]?.author).toBe('renamed');
    community.interact(alice, taskId, { ...like, enabled: false });
    community.interact(alice, taskId, { ...mark, enabled: false });
    expect(community.library(alice).bookmarks).toEqual([]);
    expect(community.library(bob).counts.likes).toBe(0);
    const remove = { action: 'delete', id, digest };
    expect(() => community.interact(alice, taskId, remove)).toThrow(/无权/u);
    community.interact(alice, taskId, { ...post, parentId: id, body: 'A reply' });
    const deleted = community.interact(admin, taskId, remove);
    expect(deleted.posts.find(item => item.id === id)).toMatchObject({ body: '', author: '' });
    expect(deleted.posts.find(item => item.parentId === id)?.body).toBe('A reply');
    expect(() => community.interact(alice, taskId, like)).toThrow(/已删除/u);
    expect(community.library(bob).posts).toEqual([]);
    community.interact(bob, taskId, mark);
    community.moderate(alice, taskId, 'withdraw', {});
    expect(() => community.discussion(taskId)).toThrow(/不存在/u);
    expect(() => community.interact(alice, taskId, post)).toThrow(/不存在/u);
    expect(community.library(bob).bookmarks).toEqual([]);
    expect(community.library(alice).counts).toEqual({ discussions: 0, published: 0, solutions: 0, likes: 0 });
  });

  it('requires a browser session for private records and writes, enforcing profile and rolling post limits', async () => {
    const { community } = setup();
    const { id, digest } = community.practice().problems[0]!;
    const post = { action: 'post', kind: 'discussion', body: 'A question', digest };
    const route = {
      method: 'POST',
      path: `/api/community/practice/${id}/discussion`,
      body: async () => post,
      writable: true,
    };
    await expect(handleCommunityRequest(community, route)).rejects.toMatchObject({ status: 401 });
    await expect(handleCommunityRequest(community, { ...route, actor: alice, viaToken: true })).rejects.toMatchObject({
      status: 403,
    });
    await expect(handleCommunityRequest(community, { ...route, actor: alice, writable: false })).rejects.toMatchObject({
      status: 503,
    });
    const library = { ...route, method: 'GET', path: '/api/community/practice/library' };
    await expect(handleCommunityRequest(community, library)).rejects.toMatchObject({ status: 401 });
    await expect(handleCommunityRequest(community, { ...library, actor: alice, viaToken: true })).rejects.toMatchObject(
      { status: 403 },
    );
    expect(() => community.interact(admin, id, post)).toThrow(/公开名称/u);
    for (let index = 0; index < 20; index++) community.interact(alice, id, post);
    expect(() => community.interact(alice, id, post)).toThrow(/20 条/u);
    expect(community.interact(bob, id, post).posts).toHaveLength(21);
  });

  it('only publishes the checked draft revision, keeping the reference private and the goal immutable', async () => {
    const { community, storage, runner } = setup();
    const { draft } = community.saveDraft(alice, { ...contribution, proof: 'sorry' });
    const { id } = draft;
    const publishInput = { revision: 1, acknowledged: true };
    expect(community.drafts(bob).drafts).toEqual([]);
    expect(community.practice(alice).problems).toHaveLength(11072);
    expect(() => community.checkDraft(bob, id, { revision: 1 })).toThrow();
    expect(() => community.publishDraft(alice, id, publishInput)).toThrow(/校验/u);
    community.checkDraft(alice, id, { revision: 1 });
    await community.settled();
    expect(() => community.publishDraft(alice, id, publishInput)).toThrow(/校验/u);
    community.saveDraft(alice, { ...contribution, id, revision: 1 });
    const checked = community.checkDraft(alice, id, { revision: 2 });
    await community.settled();
    expect(community.drafts(alice).drafts[0]?.check?.status).toBe('accepted');
    expect(() => community.submission(admin, checked.draft.check!.id)).toThrow(/不存在/u);
    expect(() => community.publishDraft(alice, id, { revision: 2, acknowledged: false })).toThrow();
    community.saveDraft(alice, { ...contribution, id, revision: 2, statement: '∀ n : Nat, n ^ 5 % 30 = n % 30' });
    expect(() => community.publishDraft(alice, id, { ...publishInput, revision: 2 })).toThrow(/版本/u);
    expect(() => community.publishDraft(alice, id, { ...publishInput, revision: 3 })).toThrow(/校验/u);
    community.checkDraft(alice, id, { revision: 3 });
    await community.settled();
    const restarted = new WebCommunity(storage, runner, { now: () => clock });
    restarted.publishDraft(alice, id, { ...publishInput, revision: 3 });
    expect(restarted.practice(alice).attempts).toEqual([]);
    expect(restarted.practice().problems.at(-1)).toMatchObject({
      id,
      solvers: 0,
      contribution: { author: 'alice', featured: false },
    });
    expect(
      JSON.stringify([restarted.practice(), restarted.practice(bob), restarted.overview(), restarted.me(alice)]),
    ).not.toContain('private reference');
    expect(() => restarted.saveDraft(alice, { ...contribution, id, revision: 4 })).toThrow(/不能修改/u);
    restarted.saveDraft(alice, {
      ...contribution,
      id,
      revision: 4,
      statement: '∀ n : Nat, n ^ 5 % 30 = n % 30',
      title: 'Correction',
    });
    expect(restarted.practice().problems.at(-1)?.title.zh).toBe('Correction');
    expect(restarted.me(alice).limits.submissionsLeft).toBe(17);
  });

  it('ranks distinct featured solves by first acceptance with ties, renames, author exclusion and withdrawal', async () => {
    let now = Date.parse('2026-12-01T00:00:00Z');
    const service = new WebCommunity(new WebStorage(), fakeRunner().runner, { now: () => now });
    service.setProfile(alice, { handle: 'alice' });
    service.setProfile(bob, { handle: 'bob' });
    service.setProfile(admin, { handle: 'charlie' });
    const problem = await contribute(service);
    for (const person of [alice, bob, admin]) service.submitPractice(person, problem);
    await service.settled();
    expect(service.standings().all).toEqual([]);
    expect(service.practice().problems.at(-1)?.solvers).toBe(2);
    expect(() => service.moderate(alice, problem.taskId, 'feature', { featured: true })).toThrow();
    expect(() => service.moderate(bob, problem.taskId, 'withdraw', {})).toThrow();
    service.moderate(bob, problem.taskId, 'report', { reason: 'rights' });
    expect(service.practice(admin).problems.at(-1)?.contribution?.reports).toEqual(['rights']);
    expect(service.practice(alice).problems.at(-1)?.contribution?.reports).toBeUndefined();
    service.moderate(admin, problem.taskId, 'feature', { featured: true });
    expect(service.standings(bob).week).toEqual([
      { playerId: service.practice(bob).memberId, name: 'bob', mine: true, rank: 1, solved: 1 },
      { playerId: service.practice(admin).memberId, name: 'charlie', mine: false, rank: 1, solved: 1 },
    ]);
    now += 8 * 86_400_000;
    service.setProfile(bob, { handle: 'robert' });
    service.submitPractice(bob, problem);
    const featured = service.practice().problems[0]!;
    service.submitPractice(bob, { ...problem, taskId: featured.id, digest: featured.digest });
    await service.settled();
    expect(service.standings().week).toMatchObject([{ name: 'robert', solved: 1 }]);
    expect(service.standings().all).toMatchObject([
      { name: 'robert', solved: 2, rank: 1 },
      { name: 'charlie', solved: 1, rank: 2 },
    ]);
    service.moderate(alice, problem.taskId, 'withdraw', {});
    expect(service.standings().all).toMatchObject([{ name: 'robert', solved: 1 }]);
    expect(service.practice(bob).attempts).toHaveLength(3);
    expect(() => service.submitPractice(bob, problem)).toThrow(/不存在/u);
  });

  it('preserves draft edits offline and bounds publication without counting withdrawn problems as free slots', async () => {
    const storage = new WebStorage();
    const offline = new WebCommunity(storage);
    const { draft } = offline.saveDraft(alice, contribution);
    expect(() => offline.checkDraft(alice, draft.id, { revision: 1 })).toThrow(/不可用/u);
    const { community } = setup(storage);
    for (let count = 0; count < 3; count++) {
      const submitted = await contribute(community);
      community.moderate(alice, submitted.taskId, 'withdraw', {});
    }
    await expect(contribute(community)).rejects.toThrow(/24 小时/u);
  });

  it('does not write first solves when a problem is withdrawn during a check', async () => {
    const { community, storage } = setup();
    const problem = await contribute(community);
    const submitted = community.submitPractice(bob, problem);
    community.moderate(admin, problem.taskId, 'withdraw', {});
    await community.settled();
    expect(community.submission(bob, submitted.submission.id).submission).toMatchObject({
      status: 'rejected',
      practice: { interrupted: true },
    });
    expect(storage.listRecords(['community', 'practice', problem.taskId, problem.digest, 'solves'])).toEqual([]);
  });

  it('skips reserved built-in IDs when allocating community drafts', () => {
    const { community, storage } = setup();
    const { draft } = community.saveDraft(alice, contribution);
    expect(draft.id).toBe('P1001');
    const initial = storage.getRecord<object>(['community', 'contributions', 'P1001.json']);
    storage.saveRecord(['community', 'contributions', 'P900000.json'], { ...initial, id: 'P900000' });
    expect(community.saveDraft(bob, contribution).draft.id).toBe('P911001');
  });

  it('sends only progress and current publications on a matching catalog refresh', async () => {
    const { community } = setup();
    const { catalogVersion, problems } = community.practice();
    const exercise = problems.at(-1)!;
    expect(exercise.id).toBe('P911000');
    const request = {
      method: 'GET',
      path: `/api/community/practice/updates/${catalogVersion}`,
      writable: false,
      body: async () => undefined,
    };
    const initial = await handleCommunityRequest(community, request);
    expect(initial.body).toMatchObject({ catalogVersion, progress: [], published: [] });
    expect(initial.body).not.toHaveProperty('problems');
    community.submitPractice(alice, { taskId: exercise.id, digest: exercise.digest, proof: 'trivial' });
    await community.settled();
    const publicTask = await contribute(community, bob);
    const mine = await handleCommunityRequest(community, { ...request, actor: alice });
    expect(mine.body).toMatchObject({
      progress: [{ id: exercise.id, solved: true, solvers: 1 }],
      published: [{ id: publicTask.taskId }],
    });
    const other = await handleCommunityRequest(community, request);
    expect(other.body).toMatchObject({ progress: [{ id: exercise.id, solved: false, solvers: 1 }], attempts: [] });
    expect(JSON.stringify(other.body)).not.toContain(exercise.statement);
    const stale = community.refreshPractice(undefined, '0'.repeat(64), true);
    expect('problems' in stale && stale.problems.length).toBe(11072 + 1);
  });

  it('checks a fixed practice goal for each solver and keeps all practice sources private', async () => {
    const { runner, calls } = fakeRunner();
    const storage = new WebStorage();
    const service = new WebCommunity(storage, runner, { concurrency: 2 });
    const lessons = service.practice().problems;
    expect(Object.keys(practiceProofs)).toEqual(lessons.map(problem => problem.id));
    expect(lessons.map(problem => problem.id)).toEqual([
      'P033',
      'P034',
      'P035',
      'P036',
      'P045',
      'P046',
      'P047',
      'P048',
      'P057',
      'P058',
      'P059',
      'P060',
      ...Array.from({ length: 60 }, (_, index) => 'P' + String(61 + index).padStart(3, '0')),
      ...Array.from({ length: 11000 }, (_, index) => 'P' + (900001 + index)),
    ]);
    const sourced = lessons.slice(12);
    expect(sourced.every(lesson => lesson.environment === 'mathlib')).toBe(true);
    expect(new Set(sourced.map(lesson => lesson.source)).size).toBe(11060);
    expect(new Set(lessons.map(lesson => lesson.statement)).size).toBe(lessons.length);
    expect(sourced.filter(lesson => lesson.source?.startsWith('IMO '))).toHaveLength(136);
    expect(sourced.filter(lesson => lesson.source?.startsWith('Putnam '))).toHaveLength(8);
    expect(sourced.filter(lesson => lesson.source?.startsWith('USAMO '))).toHaveLength(94);
    expect(sourced.filter(lesson => lesson.source?.startsWith('Mathlib · '))).toHaveLength(10305);
    expect(sourced.filter(lesson => lesson.source?.startsWith('Lean Workbook '))).toHaveLength(517);
    for (const lesson of lessons) {
      for (const field of [lesson.title, lesson.description, lesson.hint, lesson.topic]) {
        expect(field.zh.trim()).not.toBe('');
        expect(field.en.trim()).not.toBe('');
      }
      expect(JSON.stringify(lesson)).not.toContain(JSON.stringify(practiceProofs[lesson.id]!).slice(1, -1));
    }
    const attempt = { taskId: 'P033', digest: lessons[0]!.digest, proof: 'trivial' };
    const first = service.submitPractice(alice, attempt).submission;
    service.submitPractice(bob, attempt);
    await service.settled();
    expect(calls[0]).toMatchObject({
      candidateTarget: { name: 'solution', expectedType: 'TheoremOSCommunity.P033.Goal' },
      dependencySources: [
        { file: 'TheoremOSCommunity/P033.lean', source: expect.stringContaining(lessons[0]!.statement) },
      ],
    });
    expect(service.practice(alice).problems[0]).toMatchObject({ solved: true, solvers: 2 });
    expect(service.practice(bob).attempts).toMatchObject([{ status: 'accepted' }]);
    expect(service.practice().attempts).toEqual([]);
    expect(service.practice().problems[0]).toMatchObject({ solved: false, solvers: 2 });
    expect(service.submission(alice, first.id).submission.source).toContain('trivial');
    for (const caller of [undefined, bob, admin]) expect(() => service.submission(caller, first.id)).toThrow(/不存在/u);
    service.submitPractice(alice, attempt);
    service.submitPractice(alice, { ...attempt, proof: 'simp' });
    await service.settled();
    const restarted = new WebCommunity(storage, runner);
    expect(restarted.practice(alice).problems[0]).toMatchObject({ solved: true, solvers: 2 });
    expect(restarted.practice(alice).attempts).toHaveLength(3);
    expect(restarted.practice(alice).attempts).toContainEqual(expect.objectContaining({ status: 'rejected' }));
    expect(restarted.me(alice).submissions).toEqual([]);
    expect(restarted.overview()).toMatchObject({ people: [], activity: [], totals: { tasks: 0, submissions: 0 } });
  });

  it('shares capacity with bounties, rejects stale goals and distinguishes checker failures', async () => {
    const service = new WebCommunity(new WebStorage(), async input => {
      if (input.source.includes('timeout')) return { timedOut: true, output: '', exitCode: null };
      return { timedOut: false, output: '', exitCode: 0 };
    });
    service.setProfile(alice, { handle: 'alice' });
    await publish(service);
    const { id, digest } = service.practice().problems[0]!;
    const attempt = { taskId: id, digest, proof: 'trivial' };
    expect(() => service.submitPractice(alice, { ...attempt, digest: 'old' })).toThrow(/更新/u);
    expect(() => service.submitPractice(alice, { ...attempt, proof: '  ' })).toThrow();
    expect(() => service.submitPractice(alice, { ...attempt, proof: '#eval 1' })).toThrow();
    service.submitPractice(alice, attempt);
    service.submitPractice(alice, { ...attempt, proof: 'timeout' });
    expect(() => service.submit(alice, { taskId: 'T1', source: good() })).toThrow(/等待校验/u);
    await service.settled();
    expect(service.practice(alice).attempts).toContainEqual(expect.objectContaining({ interrupted: true }));
    expect(service.practice(alice).problems[0]).toMatchObject({ solved: false, solvers: 0 });
    expect(service.me(alice).limits.submissionsLeft).toBe(18);
  });

  it('only lets admins publish, and compiles the module first', async () => {
    const { community, calls } = setup();
    await expect(
      community.createTask(alice, { title: 'x', environment: 'standard', statement: 'True' }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      community.createTask(admin, { title: 'x', environment: 'standard', statement: 'True', prelude: 'import Lean' }),
    ).rejects.toMatchObject({ status: 400 });
    const { task } = await publish(community);
    expect(task).toMatchObject({ id: 'T1', status: 'open', currentPoints: 5, module: 'TheoremOSCommunity.T1' });
    expect(calls[0]).toMatchObject({ sourceFile: 'TheoremOSCommunity/T1.lean', environment: 'standard' });
    expect((await publish(community)).task.id).toBe('T2');
  });

  it('applies pending and rolling hourly limits to recovered records before inspecting source', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-community-limits-'));
    try {
      const store = new WebStorage(root),
        first = setup(store).community;
      await publish(first);
      for (let i = 0; i < 20; i++) {
        first.submit(alice, { taskId: 'T1', source: bad() });
        await first.settled();
      }
      expect(() => first.submit(alice, { taskId: 'T1', source: '' })).toThrow(/每小时/u);
      await first.close();
      let finish!: () => void;
      const gate = new Promise<void>(resolve => {
        finish = resolve;
      });
      const later = new WebCommunity(
        store,
        async () => {
          await gate;
          return { output: '', exitCode: 1, timedOut: false };
        },
        { now: () => clock + 3_600_000 },
      );
      later.submit(alice, { taskId: 'T1', source: good() });
      later.submit(alice, { taskId: 'T1', source: good() });
      expect(() => later.submit(alice, { taskId: 'T1', source: '' })).toThrow(/等待校验/u);
      expect(later.task('T1').task.submissions).toBe(22);
      finish();
      await later.settled();
      await later.close();
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
  it('awards the first accepted proof the points locked at submit time, and marks later ones late', async () => {
    const { community, calls } = setup();
    await publish(community);
    clock += 2 * 3_600_000;
    community.claim(alice, 'T1');
    expect(community.task('T1').claimants).toEqual([expect.objectContaining({ who: 'alice' })]);
    expect(() => community.submit(bob, { taskId: 'T1', source: '#eval 1' })).toThrow(/#eval/u);
    const rejected = community.submit(bob, { taskId: 'T1', source: bad(), model: 'model-b', harness: 'h' });
    await community.settled();
    expect(community.submission(bob, rejected.submission.id).submission).toMatchObject({
      status: 'rejected',
      reason: 'simp made no progress',
    });
    expect(() => community.submission(alice, rejected.submission.id)).toThrow(/不存在/u);
    const first = community.submit(alice, { taskId: 'T1', source: good(), model: 'gpt-x', harness: 'codex' });
    const second = community.submit(bob, { taskId: 'T1', source: good() });
    clock += 10 * 3_600_000;
    await community.settled();
    expect(calls.at(-2)).toMatchObject({
      sourceFile: 'Submission.lean',
      candidateTarget: { name: 'solution', expectedType: 'TheoremOSCommunity.T1.Goal' },
      dependencySources: [{ file: 'TheoremOSCommunity/T1.lean' }],
    });
    expect(community.submission(undefined, first.submission.id).submission).toMatchObject({
      status: 'accepted',
      points: 7,
      who: 'alice',
      mine: false,
    });
    expect(community.submission(bob, second.submission.id).submission.status).toBe('late');
    const detail = community.task('T1');
    expect(detail.task).toMatchObject({ status: 'solved', points: 7, solver: 'alice', model: 'gpt-x' });
    expect(detail.solution?.source).toBe(good());
    expect(detail.claimants).toEqual([]);
    expect(() => community.submit(bob, { taskId: 'T1', source: good() })).toThrow(/先解出/u);
    const overview = community.overview();
    expect(overview.people).toEqual([{ name: 'alice', points: 7, solved: 1 }]);
    expect(overview.models).toEqual([{ name: 'gpt-x', points: 7, solved: 1 }]);
    expect(overview.harnesses).toEqual([{ name: 'codex', points: 7, solved: 1 }]);
    expect(overview.activity.map(item => item.kind)).toEqual([
      'late',
      'accepted',
      'submitted',
      'submitted',
      'rejected',
      'submitted',
      'claimed',
      'published',
    ]);
    expect(JSON.stringify(overview)).not.toContain(alice.key);
    expect(overview.week).toEqual({ people: overview.people, models: overview.models, harnesses: overview.harnesses });
    expect(overview.totals.working).toBe(0);
    clock += 8 * 86_400_000;
    expect(community.overview().week).toEqual({ people: [], models: [], harnesses: [] });
    expect(community.overview().people).toEqual(overview.people);
  });

  it('counts each person holding a live claim once', async () => {
    const { community } = setup();
    for (let index = 0; index < 2; index++) await publish(community);
    community.claim(alice, 'T1');
    community.claim(alice, 'T2');
    community.claim(bob, 'T2');
    expect(community.overview().totals.working).toBe(2);
    clock += 49 * 3_600_000;
    expect(community.overview().totals.working).toBe(0);
  });

  it('keeps blank self-reports apart from a model literally named like the placeholder', async () => {
    const { community } = setup();
    for (let index = 0; index < 3; index++) await publish(community);
    community.submit(alice, { taskId: 'T1', source: good('T1') });
    community.submit(alice, { taskId: 'T2', source: good('T2') });
    community.submit(bob, { taskId: 'T3', source: good('T3'), model: '未填写' });
    await community.settled();
    expect(community.overview().models).toEqual([
      { name: '未填写', points: 10, solved: 2, unnamed: true },
      { name: '未填写', points: 5, solved: 1 },
    ]);
  });

  it('limits claims and pending work, and needs a public handle first', async () => {
    const storage = new WebStorage(),
      seeded = setup(storage).community;
    for (let index = 0; index < 5; index++)
      await seeded.createTask(admin, { title: `t${index}`, environment: 'standard', statement: 'True' });
    const community = new WebCommunity(storage, () => new Promise(() => {}), { now: () => clock });
    expect(() => community.claim({ key: 'd'.repeat(64) }, 'T1')).toThrow(/名称/u);
    for (const id of ['T1', 'T2', 'T3']) community.claim(alice, id);
    community.claim(alice, 'T1');
    expect(() => community.claim(alice, 'T4')).toThrow(/最多同时认领/u);
    community.release(alice, 'T3');
    community.claim(alice, 'T4');
    expect(community.me(alice).claims.map(item => item.taskId)).toEqual(['T1', 'T2', 'T4']);
    clock += 49 * 3_600_000;
    expect(community.me(alice).claims).toEqual([]);
    community.submit(bob, { taskId: 'T1', source: good() });
    community.submit(bob, { taskId: 'T1', source: good() });
    expect(() => community.submit(bob, { taskId: 'T1', source: good() })).toThrow(/等待校验/u);
    community.setProfile(bob, { handle: 'ＢＯＢ' });
    expect(() => community.setProfile(alice, { handle: 'BOB' })).toThrow(/已被使用/u);
    community.setProfile(bob, { handle: 'robert' });
    expect(community.setProfile({ key: 'e'.repeat(64) }, { handle: 'Bob' }).profile?.handle).toBe('Bob');
    expect(() => community.setProfile(alice, { handle: '<x>' })).toThrow(/名称/u);
  });
  it('re-checks queued submissions after a restart', async () => {
    const storage = new WebStorage(),
      first = setup(storage, {
        runner: async input =>
          input.candidateTarget ? new Promise(() => {}) : { output: '', exitCode: 0, timedOut: false },
        calls: [],
      }).community;
    await publish(first);
    const queued = first.submit(alice, { taskId: 'T1', source: good() });
    const restarted = new WebCommunity(storage, fakeRunner().runner, { now: () => clock });
    await restarted.settled();
    expect(restarted.submission(alice, queued.submission.id).submission.status).toBe('accepted');
  });

  it('issues one personal agent token at a time and stores only its digest', () => {
    const { community, storage } = setup();
    const { token } = community.issueToken(alice);
    expect(community.actorForToken(token)).toEqual({ key: alice.key });
    const next = community.issueToken(alice).token;
    expect(community.actorForToken(token)).toBeUndefined();
    expect(community.actorForToken(next)).toEqual({ key: alice.key });
    const saved = JSON.stringify(
      storage.listRecords(['community', 'tokens']).map(file => storage.getRecord(['community', 'tokens', file])),
    );
    expect(saved).not.toContain(next);
    community.revokeToken(alice);
    expect(community.actorForToken(next)).toBeUndefined();
    expect(community.actorForToken('tosc_short')).toBeUndefined();
  });
});

class CheckingRunner implements WebRunner {
  readonly fake = fakeRunner();
  async readiness() {
    return { ready: true, message: 'Test worker ready' };
  }
  async run(_value: WorkerInput, send: (message: WorkerMessage) => void) {
    send({ type: 'result', result: { status: 'evaluated_failed', proof: '', report: {} } });
  }
  check: WebPrecheckRunner = (input, signal) => this.fake.runner(input, signal);
}
type Client = { cookie: string; csrf: string };

describe('community routes', () => {
  let root: string, baseUrl: string, mail: { to: string; text: string }[];
  let service: ReturnType<typeof createWebService>;
  beforeEach(async () => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'theoremos-web-community-'));
    const reservation = net.createServer();
    await new Promise<void>(resolve => reservation.listen(0, '127.0.0.1', resolve));
    const port = (reservation.address() as net.AddressInfo).port;
    await new Promise<void>(resolve => reservation.close(() => resolve()));
    baseUrl = `http://127.0.0.1:${port}`;
    mail = [];
    const config = {
      ...readWebConfig({
        THEOREMOS_WEB_AUTH: 'email',
        THEOREMOS_WEB_SMTP_URL: 'log:',
        THEOREMOS_WEB_ADMINS: 'admin@example.org',
        THEOREMOS_WEB_ALLOWLIST: 'bob@example.org',
        THEOREMOS_WEB_DATA_ROOT: path.join(root, 'data'),
        THEOREMOS_WEB_PORT: String(port),
        THEOREMOS_WEB_PUBLIC_URL: baseUrl,
      }),
      staticRoot: root,
    };
    service = createWebService(config, new CheckingRunner(), {
      mailer: async message => {
        mail.push(message);
      },
      captchaAnswer: () => '12345',
    });
    await new Promise<void>(resolve => service.server.listen(port, '127.0.0.1', resolve));
  });
  afterEach(async () => {
    await service?.close();
    fs.rmSync(root, { recursive: true, force: true });
  });

  const request = (route: string, options: { client?: Client; body?: unknown; token?: string; csrf?: boolean } = {}) =>
    fetch(`${baseUrl}${route}`, {
      method: options.body === undefined ? 'GET' : 'POST',
      headers: {
        ...(options.client
          ? {
              Cookie: options.client.cookie,
              ...(options.csrf === false ? {} : { 'X-CSRF-Token': options.client.csrf }),
            }
          : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  async function login(email: string): Promise<Client> {
    const first = await request('/api/session');
    const anonymous = {
      cookie: first.headers.get('set-cookie')!.split(';')[0]!,
      csrf: ((await first.json()) as WebSession).csrfToken,
    };
    const { id } = await (await request('/api/auth/captcha', { client: anonymous, body: {} })).json();
    expect(
      (await request('/api/auth/code', { client: anonymous, body: { email, captchaId: id, captcha: '12345' } })).status,
    ).toBe(200);
    const verified = await request('/api/auth/verify', {
      client: anonymous,
      body: { email, code: mail.at(-1)!.text.match(/\b\d{6}\b/u)![0] },
    });
    return { cookie: verified.headers.get('set-cookie')!.split(';')[0]!, csrf: (await verified.json()).csrfToken };
  }

  it('keeps authoring browser-only and hides draft data from readers', async () => {
    const client = await login('bob@example.org');
    const drafts = '/api/community/practice/drafts';
    expect((await request(drafts)).status).toBe(401);
    expect((await request(drafts, { client, body: contribution, csrf: false })).status).toBe(403);
    await request('/api/community/profile', { client, body: { handle: 'bob' } });
    const { token } = await (await request('/api/community/token', { client, body: {} })).json();
    expect((await request(drafts, { token })).status).toBe(403);
    expect((await request(drafts, { token, body: contribution })).status).toBe(403);
    const { draft } = await (await request(drafts, { client, body: contribution })).json();
    expect((await request(`/api/community/practice/${draft.id}/check`, { token, body: { revision: 1 } })).status).toBe(
      403,
    );
    expect((await request(drafts, { client: await login('admin@example.org') })).status).toBe(200);
    expect(await (await request('/api/community/practice')).text()).not.toContain('private reference');
    expect(await (await request(drafts, { client })).text()).toContain('private reference');
  });

  it('serves the board publicly, guards writes, and lets an agent token claim and submit', async () => {
    expect((await request('/api/community/overview')).status).toBe(200);
    expect((await request('/api/community/me')).status).toBe(401);
    const admin = await login('admin@example.org'),
      bob = await login('bob@example.org');
    expect(
      (await request('/api/community/profile', { client: bob, body: { handle: 'bob' }, csrf: false })).status,
    ).toBe(403);
    expect((await request('/api/community/profile', { client: bob, body: { handle: 'bob' } })).status).toBe(200);
    expect(
      (
        await request('/api/community/tasks', {
          client: bob,
          body: { title: 't', environment: 'standard', statement: 'True' },
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await request('/api/community/tasks', {
          client: admin,
          body: { title: 'Cubes modulo six', environment: 'standard', statement: 'True' },
        })
      ).status,
    ).toBe(201);
    const { token } = await (await request('/api/community/token', { client: bob, body: {} })).json();
    expect((await request('/api/community/token', { token, body: {} })).status).toBe(403);
    expect((await request('/api/community/tasks/T1/claim', { token: 'tosc_' + '0'.repeat(64), body: {} })).status).toBe(
      401,
    );
    expect((await request('/api/community/tasks/T1/claim', { token, body: {} })).status).toBe(200);
    const submitted = await request('/api/community/submissions', {
      token,
      body: { taskId: 'T1', source: good(), model: 'gpt-x', harness: 'codex' },
    });
    expect(submitted.status).toBe(202);
    const { submission } = await submitted.json();
    for (let attempt = 0; attempt < 50; attempt++) {
      const current = await (await request(`/api/community/submissions/${submission.id}`, { token })).json();
      if (current.submission.status === 'accepted') break;
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    const overview = await (await request('/api/community/overview')).json();
    expect(overview.people).toEqual([{ name: 'bob', points: 10, solved: 1 }]);
    expect(overview.tasks[0]).toMatchObject({ id: 'T1', status: 'solved', solver: 'bob' });
    expect(JSON.stringify(overview)).not.toMatch(/example\.org/u);
    expect((await request(`/api/community/submissions/${submission.id}`)).status).toBe(200);
  });
});
