import { z } from 'zod';
import { WebStorage, WebStorageError } from './storage';

const id = z.string().uuid();
const index = z.number().int().nonnegative().safe();
const text = z.string().max(100_000);
const anchor = z.object({ start: index, quote: text.min(1) });
const integer = z.number().int().min(-1000000).max(1000000);
const interval = z.tuple([integer, integer]).refine(([low, high]) => low <= high);
const decimal = z
  .string()
  .max(400)
  .regex(/^-?\d+$/u);
const experiment = anchor
  .extend({
    time: index,
    trial: z
      .object({
        assumption: z.string().max(180),
        conclusion: z.string().min(1).max(180),
        x: interval,
        a: interval.optional(),
      })
      .strict(),
    result: z
      .object({
        tested: index.max(5000),
        failed: index.max(5000),
        witness: z
          .object({ x: integer, a: integer.optional(), lhs: decimal, rhs: decimal, holds: z.literal(false) })
          .strict()
          .optional(),
      })
      .strict(),
  })
  .strict()
  .refine(({ trial, result }) => {
    const count = (trial.x[1] - trial.x[0] + 1) * (trial.a ? trial.a[1] - trial.a[0] + 1 : 1);
    if (count > 5000 || result.tested > count || result.failed > result.tested) return false;
    const { witness } = result;
    if (!witness) return result.failed === 0;
    if (!result.failed || witness.x < trial.x[0] || witness.x > trial.x[1]) return false;
    return trial.a
      ? witness.a !== undefined && witness.a >= trial.a[0] && witness.a <= trial.a[1]
      : witness.a === undefined;
  });
const annotation = anchor
  .extend({
    id,
    kind: z.enum(['question', 'verify', 'understood', 'insight']),
    body: z.string().max(4000),
    time: index,
  })
  .strict();
const coordinate = index.max(1000);
const region = anchor
  .extend({
    box: z
      .tuple([coordinate, coordinate, coordinate, coordinate])
      .refine(([x, y, right, bottom]) => x < right && y < bottom),
  })
  .strict();
const proofRoute = z
  .object({
    name: z.string().max(120).trim(),
    status: z.enum(['working', 'blocked', 'paused', 'failed', 'drafted']),
    idea: z.string().max(4000),
  })
  .strict();
const version = z
  .object({
    premiseCount: index.optional(),
    problemGiven: z.literal(true).optional(),
    projectName: z.string().max(80).trim().min(1).optional(),
    proofRoute: proofRoute.optional(),
    time: index,
    text,
    problem: text,
    gap: text,
    next: text,
    tried: text,
    confirmed: z.boolean(),
    annotations: z.array(annotation).optional(),
    progressAt: index.optional(),
  })
  .strict();
const citation = z
  .object({
    book: z.string().max(128),
    section: index,
    label: text,
    quote: text,
    arxiv: z.string().max(256).optional(),
  })
  .strict();
const response = z
  .object({
    kind: z.enum([
      'hint',
      'explain',
      'review',
      'complete',
      'solve',
      'conditions',
      'generalize',
      'compare',
      'explore',
      'audit',
    ]),
    model: z.string().max(512),
    answer: text,
    question: text,
    depth: index.optional(),
    problem: text.optional(),
    selected: text,
    reviewPrefix: text.optional(),
    wholeReview: z.literal(true).optional(),
    appeal: z
      .object({
        step: index.min(1).max(100_000),
        reference: z.string().regex(/^(?:problem|step:[1-9]\d{0,5}|S[1-9]\d{0,5}|additional)$/u),
        reviewTime: index.optional(),
        local: z.literal(true).optional(),
      })
      .strict()
      .optional(),
    premiseCount: index.optional(),
    problemGiven: z.literal(true).optional(),
    time: index,
    citations: z.array(citation),
  })
  .strict()
  .refine(r => {
    if (!r.appeal) return true;
    if (r.kind !== 'review' || !r.wholeReview || !r.reviewPrefix || !r.question.trim()) return false;
    const { step, reference, local } = r.appeal;
    const lines = r.reviewPrefix
      .split(/\r?\n/u)
      .map(line => line.trim())
      .filter(Boolean);
    if (step > lines.length || (local ? !!r.answer || !!r.model : !r.answer.trim() || !r.model.trim())) return false;
    if (reference === 'additional') return !local && r.selected === '';
    if (!r.selected.trim()) return false;
    if (reference === 'problem') return r.problem === r.selected;
    if (reference.startsWith('S')) return r.citations[Number(reference.slice(1)) - 1]?.quote === r.selected;
    const n = Number(reference.slice(5));
    return n < step && lines[n - 1] === r.selected;
  });
const notebook = version
  .extend({
    id,
    scope: z.string().min(1).max(512),
    title: z
      .string()
      .max(4096)
      .refine(s => !!s.trim()),
    photo: z
      .string()
      .max(3_000_000)
      .regex(/^(?:data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2})?$/u),
    transcription: text,
    regions: z.array(region).optional(),
    experiments: z.array(experiment).optional(),
    start: index,
    end: index,
    help: z.enum(['hint', 'explain', 'review', 'complete', 'solve']),
    depth: z.number().int().min(1).max(3),
    origin: z
      .object({
        title: text,
        href: z
          .string()
          .url()
          .regex(/^https?:\/\//u),
        credit: text,
        version: z.string().regex(/^[a-f0-9]{64}$/u),
        code: z.string(),
        proof: z.boolean(),
      })
      .strict()
      .optional(),
    versions: z.array(version),
    responses: z.array(response),
    sources: z.array(citation),
  })
  .strict()
  .refine(n => {
    const lineCount = n.text.split(/\r?\n/u).filter(s => s.trim()).length;
    return n.start <= n.end && (!n.confirmed || n.end < lineCount) && (n.premiseCount ?? 0) <= lineCount;
  });
const update = z.object({ base: id.nullable(), revision: id, note: notebook }).strict();
type Saved = z.infer<typeof update>;

// One synchronous compare-and-replace in the web service, after session and write checks.
// The client revision doubles as a retry key if the acknowledgement never arrives.
export function accountNotebooks(storage: WebStorage, owner: string, noteId?: string, body?: unknown) {
  const directory = storage.notebookDirectory(owner);
  if (!noteId) {
    const notes = storage.listRecords(directory).flatMap(file => {
      if (!file.endsWith('.json')) return [];
      const row = storage.getRecord<Saved>([...directory, file]);
      if (!row) return [];
      const { id, scope, title, time, next, gap, confirmed, projectName, proofRoute, tried, text } = row.note;
      const annotation = row.note.annotations?.find(item => item.body.trim());
      const experiment = row.note.experiments?.[0];
      return [
        {
          id,
          scope,
          title,
          time,
          next,
          gap,
          confirmed,
          projectName,
          proofRoute,
          tried,
          lastStep: text.trimEnd().split('\n').at(-1)?.trim().slice(0, 241) || undefined,
          annotation: annotation && { kind: annotation.kind, body: annotation.body.slice(0, 241) },
          experiment: experiment && { trial: experiment.trial, result: experiment.result },
          sourceCount: row.note.sources.length,
          hasPhoto: !!row.note.photo,
          revision: row.revision,
        },
      ];
    });
    return { notes };
  }
  if (!id.safeParse(noteId).success) throw new WebStorageError(400, '推导本编号无效。');
  const path = [...directory, noteId + '.json'];
  const previous = storage.getRecord<Saved>(path);
  if (body === undefined) {
    if (!previous) throw new WebStorageError(404, '当前账户没有这份推导。');
    return previous;
  }
  const parsed = update.safeParse(body);
  if (!parsed.success || parsed.data.note.id !== noteId || parsed.data.base === parsed.data.revision)
    throw new WebStorageError(400, '请检查推导内容和选行范围。');
  const { base, revision } = parsed.data;
  if (previous?.revision === revision && previous.base === base) {
    // Parsing also puts the fields in schema order after canonical storage reordered them.
    if (JSON.stringify(notebook.parse(previous.note)) === JSON.stringify(parsed.data.note)) return { revision };
  }
  if ((previous?.revision ?? null) !== base) throw new WebStorageError(409, '另一台设备已修改这份推导。');
  storage.saveRecord(path, parsed.data);
  return { revision };
}
