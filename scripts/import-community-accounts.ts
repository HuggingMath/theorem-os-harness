/** Offline operator only: stdin is the community export; stdout contains migration receipts. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import { WebStorage } from '../apps/web/storage';
import { normalizeLogin, type WebAccount } from '../apps/web/auth';

const [root, mode] = process.argv.slice(2);
if (!root || !['check', 'apply'].includes(mode)) throw Error('Supply a data directory and check or apply');
const storage = new WebStorage(root);
const rows: { pk: number; username: string; encoded: string }[] = JSON.parse(fs.readFileSync(0, 'utf8'));
const sha = (value: string) => crypto.createHash('sha256').update(value).digest('hex');
const seen = new Set<string>();
const plans = rows.map(row => {
  const username = normalizeLogin(row.username);
  const parts = /^pbkdf2_sha256\$(\d+)\$([A-Za-z0-9]{1,64})\$([A-Za-z0-9+/]{43}=)$/.exec(row.encoded);
  if (
    !Number.isSafeInteger(row.pk) ||
    row.pk <= 0 ||
    username.includes('@') ||
    username !== row.username ||
    seen.has(username) ||
    !parts ||
    +parts[1] < 100000 ||
    +parts[1] > 2000000
  )
    throw Error('Unsupported profile or password format');
  seen.add(username);
  const key = sha(username) + '.json',
    accountPath = ['accounts', key],
    passwordPath = ['passwords', key];
  const record = { algorithm: 'pbkdf2_sha256', iterations: +parts[1], salt: parts[2], digest: parts[3] };
  const prior = storage.getRecord<WebAccount & { communityImportId?: number }>(accountPath);
  const password = storage.getRecord<typeof record>(passwordPath);
  if (prior || password) {
    if (
      !prior ||
      prior.username !== username ||
      prior.communityImportId !== row.pk ||
      !prior.huggingMathOnly ||
      !password ||
      password.algorithm !== record.algorithm ||
      password.iterations !== record.iterations ||
      password.salt !== record.salt ||
      password.digest !== record.digest
    )
      throw Error('Central username or credential conflict; no merge performed');
  }
  return { accountPath, passwordPath, record, prior, row };
});
if (mode === 'check') console.log(JSON.stringify({ eligible: plans.length }));
else
  console.log(
    JSON.stringify(
      plans.map(({ accountPath, passwordPath, record, prior, row }) => {
        const account = prior ?? {
          id: crypto.randomUUID(),
          username: row.username,
          createdAt: new Date().toISOString(),
          completionEmail: false,
          huggingMathOnly: true,
          communityImportId: row.pk,
        };
        if (!prior) {
          if (!storage.createRecord(passwordPath, record)) throw Error('Concurrent credential creation');
          if (!storage.createRecord(accountPath, account)) {
            storage.deleteRecord(passwordPath);
            throw Error('Concurrent identity creation');
          }
        }
        const stored = storage.getRecord<WebAccount>(accountPath);
        if (stored?.id !== account.id) throw Error('Central identity readback failed');
        return { pk: row.pk, username: row.username, id: account.id, checksum: sha(row.encoded) };
      }),
    ),
  );
