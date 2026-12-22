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
  step: { captchaId: string } | { email: string; workbenchTermsVersion?: string; rejected?: boolean };
};
type Grant = { sub: string; login: string; challenge: string; expiresAt: number };

type LoginPageOptions = {
  error?: string;
  workbenchTermsVersion?: string;
  emailOpen?: boolean;
  login?: string;
  email?: string;
};

function inputValue(value = '') {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function loginPage(id: string, image: string | undefined, options: LoginPageOptions = {}) {
  const { error, workbenchTermsVersion, emailOpen } = options;
  const form = `<form class="login-form" method="post" action="${authorizePath}"><input name="flow" type="hidden" value="${id}">`;
  const submit = (text: string) =>
    `<button class="button button-primary login-submit" type="submit">${text}</button></form>`;
  const password = `${form}<label for="login">Username or email</label>
    <input id="login" name="login" type="text" value="${inputValue(options.login)}" autocomplete="username" autocapitalize="none" spellcheck="false" required>
    <label for="password">Password</label><input id="password" type="password" name="password" autocomplete="current-password" required>
    ${submit('Sign in with password')}`;
  const email = `${form}<label for="email">Email</label>
    <input id="email" type="email" name="email" value="${inputValue(options.email)}" autocomplete="email" required>
    <label for="captcha">Digits in the image</label><div class="login-captcha-row">
    <input id="captcha" name="captcha" inputmode="numeric" pattern="[0-9]{5}" maxlength="5" required>
    <img src="${image}" alt="Five-digit verification image" width="150" height="45"></div>
    ${submit('Send email code')}`;
  const verify = `${form}<label for="code">Email verification code</label>
    <input class="login-code mono" id="code" name="code" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required${error ? ' autofocus aria-invalid="true" aria-describedby="login-error"' : ''}>
    ${workbenchTermsVersion ? '<label class="checkbox-option login-terms"><input name="workbench_terms" value="accepted" type="checkbox"><span>Also sign in to TheoremOS. I agree to the workbench <a href="/terms.html" target="_blank" rel="noopener">terms</a> and <a href="/privacy.html" target="_blank" rel="noopener">privacy notice</a>.</span></label>' : ''}
    ${submit('Sign in')}`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Sign in to HuggingMath · TheoremOS</title><link rel="icon" href="/assets/favicon.svg">
    <script src="/theme.js"></script><link rel="stylesheet" href="/app.css"></head><body class="login-page">
    <main class="login-shell"><a class="brand" href="https://theoremos.huggingmath.com/en/" aria-label="TheoremOS home">
    <img src="/assets/mark.svg" alt="" width="26" height="26"><span>Theorem<span class="brand-os">OS</span></span></a>
    <section class="login-card" aria-labelledby="login-heading"><h1 id="login-heading">${image ? 'Sign in to HuggingMath' : 'Check your email'}</h1>
    <p class="login-lead">${image ? 'Use your TheoremOS account to continue to the community.' : `Enter the six-digit code sent to ${inputValue(options.email)}.`}</p>
    ${image ? '' : `${form}<button class="text-button" type="submit" name="change_email" value="1">Change email address</button></form>`}
    ${error ? '<div id="login-error" class="inline-error" role="alert">' + error + '</div>' : ''}
    ${image ? (emailOpen ? email : password) + '<details><summary class="text-button">' + (emailOpen ? 'Use a password' : 'Use an email code') + '</summary>' + (emailOpen ? password : email) + '</details>' : verify}
    ${form}<button class="text-button" type="submit" name="cancel" value="1">Cancel sign-in</button></form>
    </section><p class="login-footer"><a href="https://huggingmath.com/">HuggingMath community</a> · <a href="/guide.html">Guide</a> · <a href="/terms.html">Terms</a> · <a href="/privacy.html">Privacy</a></p>
    </main></body></html>`;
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
    if (
      url.searchParams.get('prompt') !== 'login' &&
      account &&
      this.auth.allowed(accountLogin(account), 'huggingmath')
    ) {
      return { redirect: this.redirect({ state, challenge }, account) };
    }
    return { html: this.emailForm({ state, challenge }, ip) };
  }

  verificationPage(state: string, cookieHeader = '') {
    const name = this.verificationCookie(state) + '=';
    const id = cookieHeader
      .split(';')
      .map(cookie => cookie.trim())
      .find(cookie => cookie.startsWith(name))
      ?.slice(name.length);
    const form = id && this.forms.get(id);
    if (!id || !form || form.state !== state || form.expiresAt <= Date.now() || !('email' in form.step))
      throw invalid();
    const { email, workbenchTermsVersion, rejected } = form.step;
    return {
      html: loginPage(id, undefined, {
        email,
        workbenchTermsVersion,
        error: rejected
          ? 'The code is incorrect or expired. To request a new code, choose Change email address.'
          : undefined,
      }),
    };
  }

  private verificationCookie(state: string) {
    return `hm_verify_${state}`;
  }

  private verificationRedirect(state: string, id: string) {
    return {
      redirect: `${authorizePath}?verify=${encodeURIComponent(state)}`,
      verificationCookie: { name: this.verificationCookie(state), value: id, maxAge: formLifetime / 1000 },
    };
  }

  private emailForm(authorization: Authorization, ip: string, options: LoginPageOptions = {}) {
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
    return loginPage(id, captcha.image, options);
  }

  async submit(ip: string, body: URLSearchParams) {
    const id = body.get('flow') ?? '';
    const form = this.forms.get(id);
    if (!form || form.expiresAt <= Date.now()) throw invalid();
    if (body.get('cancel') === '1') {
      this.forms.delete(id);
      const callback = new URL(this.config.callback);
      callback.searchParams.set('state', form.state);
      callback.searchParams.set('error', 'access_denied');
      return { redirect: callback.href };
    }
    if ('email' in form.step && body.get('change_email') === '1') {
      const html = this.emailForm(form, ip, { emailOpen: true, email: form.step.email });
      this.forms.delete(id);
      return { html };
    }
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
            html: this.emailForm(form, ip, {
              error: 'Sign-in failed. Check your account and password or try again later.',
              login: body.get('login') ?? '',
            }),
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
        return this.verificationRedirect(form.state, codeForm);
      } catch (error) {
        if (!(error instanceof WebAuthError)) throw error;
        return {
          html: this.emailForm(form, ip, {
            error: 'The code could not be sent. Check your invitation and verification image, then try again.',
            emailOpen: true,
            email: body.get('email') ?? '',
          }),
        };
      }
    }
    let account: WebAccount;
    try {
      account = this.auth.verifyCode({ email: form.step.email, code: body.get('code') }, 'huggingmath');
    } catch (error) {
      if (!(error instanceof WebAuthError)) throw error;
      form.step.rejected = true;
      return this.verificationRedirect(form.state, id);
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
