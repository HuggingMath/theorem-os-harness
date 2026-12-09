import crypto from 'node:crypto';
import { WebAuth, WebAuthError, type WebAccount } from './auth';
import type { HuggingMathLoginConfig } from './config';
import { accountLogin } from './shared';

const authorizePath = '/auth/huggingmath/authorize';
const formLifetime = 10 * 60_000;
const grantLifetime = 2 * 60_000;
const maximumPending = 2_000;
const opaqueToken = () => crypto.randomBytes(32).toString('base64url');
const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('base64url');
const equal = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const encodedToken = /^[a-zA-Z0-9_-]{43}$/u;
const verifierPattern = /^[a-zA-Z0-9._~-]{43,128}$/u;
const invalid = () => new WebAuthError(400, 'The HuggingMath sign-in request is invalid or has expired.');

type Authorization = { state: string; challenge: string };
type Form = Authorization & {
  expiresAt: number;
  step: { captchaId: string } | { email: string; workbenchTermsVersion?: string };
};
type Grant = { sub: string; login: string; challenge: string; expiresAt: number };

function loginPage(id: string, image: string | undefined, error?: string, workbenchTermsVersion?: string) {
  const field = image
    ? '<label>Email <input name="email" type="email" autocomplete="email" required></label><p>' +
      '<img src="' +
      image +
      '" width="160" height="60" alt="Five-digit verification image"></p>' +
      '<label>Digits in the image <input name="captcha" inputmode="numeric" pattern="[0-9]{5}" required></label>'
    : '<label>Email verification code <input name="code" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}" required></label>';
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1"><title>Sign in to HuggingMath</title>' +
    '</head><body><main><h1>Sign in to HuggingMath</h1>' +
    (error ? '<p role="alert">' + error + '</p>' : '') +
    (image
      ? '<form method="post" action="' +
        authorizePath +
        '">' +
        '<input type="hidden" name="flow" value="' +
        id +
        '">' +
        '<label>Username or email <input name="login" autocomplete="username" required></label>' +
        '<label>Password <input name="password" type="password" autocomplete="current-password" required></label>' +
        '<p><button type="submit">Sign in with password</button></p></form><h2>Use an email code</h2>'
      : '') +
    '<form method="post" action="' +
    authorizePath +
    '"><input name="flow" type="hidden" value="' +
    id +
    '">' +
    field +
    (workbenchTermsVersion
      ? '<p><label><input name="workbench_terms" value="accepted" type="checkbox"> Also sign in to TheoremOS. I agree to the workbench <a href="/terms.html" target="_blank" rel="noopener">terms</a> and <a href="/privacy.html" target="_blank" rel="noopener">privacy notice</a>.</label></p>'
      : '') +
    '<p><button type="submit">' +
    (image ? 'Send email code' : 'Sign in') +
    '</button></p></form>' +
    '</main></body></html>'
  );
}

export class HuggingMathLogin {
  private readonly forms = new Map<string, Form>();
  private readonly grants = new Map<string, Grant>();

  constructor(
    private readonly config: HuggingMathLoginConfig,
    private readonly auth: WebAuth,
  ) {}

  private prune<T extends { expiresAt: number }>(pending: Map<string, T>) {
    for (const [id, value] of pending) if (value.expiresAt <= Date.now()) pending.delete(id);
    if (pending.size >= maximumPending) throw new WebAuthError(429, 'Too many pending sign-ins. Try again shortly.');
  }

  begin(url: URL, ip: string, account: WebAccount | undefined) {
    const state = url.searchParams.get('state') ?? '';
    const challenge = url.searchParams.get('code_challenge') ?? '';
    if (!/^[a-zA-Z0-9_-]{32,128}$/u.test(state) || !encodedToken.test(challenge)) throw invalid();
    if (account && this.auth.allowed(accountLogin(account), 'huggingmath')) {
      return { redirect: this.redirect({ state, challenge }, account) };
    }
    return { html: this.emailForm({ state, challenge }, ip) };
  }

  private emailForm(authorization: Authorization, ip: string, error?: string) {
    this.prune(this.forms);
    this.auth.prune();
    const captcha = this.auth.captcha(ip, 'huggingmath');
    const id = opaqueToken();
    this.forms.set(id, {
      state: authorization.state,
      challenge: authorization.challenge,
      expiresAt: Date.now() + formLifetime,
      step: { captchaId: captcha.id },
    });
    return loginPage(id, captcha.image, error);
  }

  async submit(ip: string, body: URLSearchParams) {
    const id = body.get('flow') ?? '';
    const form = this.forms.get(id);
    if (!form || form.expiresAt <= Date.now()) throw invalid();
    if ('captchaId' in form.step) {
      this.forms.delete(id);
      if (body.has('login')) {
        try {
          this.auth.prune();
          const account = await this.auth.loginPassword(
            ip,
            {
              login: body.get('login'),
              password: body.get('password'),
            },
            undefined,
            'huggingmath',
          );
          return { account, redirect: this.redirect(form, account), verifiedByEmail: false };
        } catch (error) {
          if (!(error instanceof WebAuthError)) throw error;
          return {
            html: this.emailForm(form, ip, 'Sign-in failed. Check your account and password or try again later.'),
          };
        }
      }
      try {
        const { email } = await this.auth.requestCode(
          ip,
          { email: body.get('email'), captchaId: form.step.captchaId, captcha: body.get('captcha') },
          'huggingmath',
        );
        this.prune(this.forms);
        const codeForm = opaqueToken();
        const workbenchTermsVersion =
          this.auth.allowed(email) && this.auth.needsTerms(email) ? this.auth.termsVersion : undefined;
        this.forms.set(codeForm, {
          ...form,
          expiresAt: Date.now() + formLifetime,
          step: { email, workbenchTermsVersion },
        });
        return { html: loginPage(codeForm, undefined, undefined, workbenchTermsVersion) };
      } catch (error) {
        if (!(error instanceof WebAuthError)) throw error;
        return {
          html: this.emailForm(
            form,
            ip,
            'The code could not be sent. Check your invitation and verification image, then try again.',
          ),
        };
      }
    }
    let account: WebAccount;
    try {
      account = this.auth.verifyCode({ email: form.step.email, code: body.get('code') }, 'huggingmath');
    } catch (error) {
      if (!(error instanceof WebAuthError)) throw error;
      return {
        html: loginPage(
          id,
          undefined,
          'The code is incorrect or expired. To request another code, start sign-in again from HuggingMath.',
          form.step.workbenchTermsVersion,
        ),
      };
    }
    this.forms.delete(id);
    if (
      form.step.workbenchTermsVersion &&
      body.get('workbench_terms') === 'accepted' &&
      form.step.workbenchTermsVersion === this.auth.termsVersion &&
      this.auth.allowed(form.step.email)
    ) {
      account = this.auth.acceptTerms(form.step.email, {
        terms: true,
        termsVersion: form.step.workbenchTermsVersion,
      });
    }
    return { account, redirect: this.redirect(form, account), verifiedByEmail: true };
  }

  private redirect(authorization: Authorization, account: WebAccount) {
    this.prune(this.grants);
    const code = opaqueToken();
    this.grants.set(code, {
      sub: account.id,
      login: accountLogin(account),
      challenge: authorization.challenge,
      expiresAt: Date.now() + grantLifetime,
    });
    const callback = new URL(this.config.callback);
    callback.searchParams.set('state', authorization.state);
    callback.searchParams.set('code', code);
    return callback.href;
  }

  authenticate(authorization?: string) {
    const match = /^Bearer ([!-~]{32,256})$/iu.exec(authorization ?? '');
    if (!match || !equal(sha256(match[1]!), sha256(this.config.clientSecret)))
      throw new WebAuthError(401, 'Invalid HuggingMath client credentials.');
  }

  async provision(body: { username?: unknown; password?: unknown }) {
    const account = await this.auth.createUsernameAccount(body.username, body.password, true);
    return { sub: account.id, username: account.username };
  }

  exchange(code: unknown, verifier: unknown) {
    if (
      typeof code !== 'string' ||
      !encodedToken.test(code) ||
      typeof verifier !== 'string' ||
      !verifierPattern.test(verifier)
    )
      throw invalid();
    const grant = this.grants.get(code);
    if (!grant || grant.expiresAt <= Date.now() || !equal(grant.challenge, sha256(verifier))) throw invalid();
    this.grants.delete(code);
    const account = this.auth.getAccount(grant.login);
    if (!this.auth.allowed(grant.login, 'huggingmath') || account?.id !== grant.sub) throw invalid();
    return account.email ? { sub: account.id, email: account.email } : { sub: account.id, username: account.username };
  }
}
