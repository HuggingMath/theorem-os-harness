import { z } from 'zod';

const commit = z.string().regex(/^[a-f0-9]{40,64}$/u);
const field = z.string().trim().min(1).max(400).optional();
export const researchNotes = z.object({ progress: field, attempts: field, blocker: field, next: field });
export const savedProgress = z.object({ commit, holes: z.number().int().nonnegative() });
export const proofDiagnostic = z.object({
  commit,
  outcome: z.enum(['passed', 'failed', 'unavailable']),
  error: z.string().max(800).optional(),
  occurrences: z.number().int().positive().optional(),
});
export type ProofDiagnostic = z.infer<typeof proofDiagnostic>;

export const failureReport = z.object({
  stop: z.enum([
    'turns',
    'time',
    'budget',
    'tail',
    'interrupted',
    'verification',
    'evaluation',
    'runtime',
    'incomplete',
  ]),
  saved: savedProgress.optional(),
  researcher: researchNotes.optional(),
  lastCheck: proofDiagnostic.optional(),
  declarations: z.array(z.object({ name: z.string().max(400), commit })).max(8),
});
export type FailureReport = z.infer<typeof failureReport>;
