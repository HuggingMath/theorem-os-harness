import { failureReport, researchNotes } from '../../src/solver/failureReport';
import type { WebRun } from './shared';
import { locale, t } from './i18n';

export function proofRecap(run: WebRun) {
  if (run.status === 'queued' || run.status === 'running' || run.result?.status === 'evaluated_passed') return [];
  const report = run.result?.report;
  const notes =
    researchNotes.safeParse(report?.researchRecap).data ??
    failureReport.safeParse(report?.failureReport).data?.researcher;
  const rows = [
    { key: 'progress', label: t('研究进展'), text: notes?.progress },
    { key: 'attempts', label: locale === 'en' ? 'Approaches tried' : '尝试方法', text: notes?.attempts },
    { key: 'blocker', label: locale === 'en' ? 'Mathematical obstacle' : '数学卡点', text: notes?.blocker },
    { key: 'next', label: locale === 'en' ? 'Suggested next step' : '下一步建议', text: notes?.next },
  ];
  return rows.filter(row => row.text);
}

export function proofProgressDescription(run: WebRun): string {
  return proofRecap(run)
    .map(row => t('{0}：{1}', row.label, row.text!))
    .join('\n');
}
