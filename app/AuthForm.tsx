"use client";

import { Eye, EyeOff, Languages, Waves } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import BrandLogo from "./BrandLogo";
import { browserClient } from "./supabase/browser";
import { useLanguage } from "./use-language";

export type AuthMode = "login" | "signup" | "forgot" | "reset";
type Field = "email" | "password" | "again";
type Notice = { tone: "error" | "ok"; text: string; source: "fields" | "server" };

const copy = {
  zh: {
    brand: "BC 钓鱼地图",
    loginTitle: "登录",
    signupTitle: "注册",
    forgotTitle: "忘记密码",
    resetTitle: "设置新密码",
    lead: "登录后，同一账号在每台设备上看到同一本渔获。",
    signupLead: "提交后会发一封确认邮件。点开邮件里的链接，这个邮箱才能登录。",
    forgotLead: "填写注册时用的邮箱。如果注册过，你会收到重设密码的邮件。",
    resetLead: "设置一个新密码，至少 8 位。",
    email: "邮箱",
    password: "密码",
    confirm: "再输入一次密码",
    showPassword: "显示密码",
    hidePassword: "隐藏密码",
    submitLogin: "登录",
    submitSignup: "注册",
    submitForgot: "发送重设邮件",
    submitReset: "保存新密码",
    pendingLogin: "正在登录…",
    pendingSignup: "正在注册…",
    pendingForgot: "正在发送…",
    pendingReset: "正在保存…",
    toSignup: "没有账号？去注册",
    toLogin: "已有账号？去登录",
    toForgot: "忘记密码",
    emailRequired: "请填写邮箱。",
    emailInvalid: "这个邮箱格式不对。",
    passwordRequired: "请填写密码。",
    confirmRequired: "请再输入一次密码。",
    short: "密码至少 8 位。",
    weak: "密码太简单，请换一个。",
    mismatch: "两次密码不一致。",
    fixFields: "请补全标红的内容。",
    wrong: "邮箱或密码不对。",
    exists: "这个邮箱已经注册，请去登录。",
    confirmMail: "这个邮箱还没确认。请打开注册邮件，点里面的链接。",
    sentTitle: "确认邮件已发出",
    sentBody: (email: string) => `请到 ${email} 打开邮件里的链接。点开之后，再用这个邮箱登录。`,
    sentHint: "没收到的话，看看垃圾邮件。链接过一段时间会失效。",
    sent: "如果这个邮箱注册过，你会收到重设邮件。",
    resetDone: "密码已更新。",
    expired: "这个链接已经失效，请重新发送重设邮件。",
    rate: "发送太频繁，请过一会儿再试。",
    failed: "暂时办不到，请稍后再试。",
    back: "我的渔获",
  },
  en: {
    brand: "BC Fishing Map",
    loginTitle: "Sign in",
    signupTitle: "Create account",
    forgotTitle: "Forgot password",
    resetTitle: "Choose a new password",
    lead: "Sign in and the same account shows the same catch log on every device.",
    signupLead: "We email you a confirmation link. The address can sign in after you open it.",
    forgotLead: "Enter the email you registered with. A reset message is sent if it has an account.",
    resetLead: "Choose a new password of at least 8 characters.",
    email: "Email",
    password: "Password",
    confirm: "Password again",
    showPassword: "Show password",
    hidePassword: "Hide password",
    submitLogin: "Sign in",
    submitSignup: "Create account",
    submitForgot: "Send reset email",
    submitReset: "Save password",
    pendingLogin: "Signing in…",
    pendingSignup: "Creating account…",
    pendingForgot: "Sending…",
    pendingReset: "Saving…",
    toSignup: "Need an account? Create one",
    toLogin: "Already registered? Sign in",
    toForgot: "Forgot password",
    emailRequired: "Enter an email.",
    emailInvalid: "That email does not look right.",
    passwordRequired: "Enter a password.",
    confirmRequired: "Enter the password again.",
    short: "Use at least 8 characters.",
    weak: "That password is too easy. Choose another.",
    mismatch: "The two passwords do not match.",
    fixFields: "Complete the fields marked in red.",
    wrong: "Email or password is wrong.",
    exists: "That email is already registered. Sign in instead.",
    confirmMail: "This email is not confirmed yet. Open the signup message and use its link.",
    sentTitle: "Confirmation email sent",
    sentBody: (email: string) => `Open the link sent to ${email}. Then sign in with this email.`,
    sentHint: "Check spam if it does not arrive. The link expires after a while.",
    sent: "If that email is registered, a reset message is on its way.",
    resetDone: "Password updated.",
    expired: "This link has expired. Send a new reset email.",
    rate: "Too many emails just now. Wait a moment and try again.",
    failed: "That did not work. Try again shortly.",
    back: "Catch log",
  },
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [language, setLanguage] = useLanguage();
  const text = copy[language];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);
  const focusField = useRef<Field | null>(null);
  const title = { login: text.loginTitle, signup: text.signupTitle, forgot: text.forgotTitle, reset: text.resetTitle }[mode];
  const lead = { login: text.lead, signup: text.signupLead, forgot: text.forgotLead, reset: text.resetLead }[mode];

  useEffect(() => {
    const field = focusField.current;
    if (!field) return;
    focusField.current = null;
    document.getElementById(`auth-${field}`)?.focus();
  }, [fieldErrors]);

  const edit = (field: Field, value: string, setValue: (value: string) => void) => {
    setValue(value);
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setNotice((current) => (current?.source === "fields" ? null : current));
  };

  const problems = () => {
    const next: Partial<Record<Field, string>> = {};
    if (mode !== "reset") {
      const trimmed = email.trim();
      if (!trimmed) next.email = text.emailRequired;
      else if (!EMAIL.test(trimmed)) next.email = text.emailInvalid;
    }
    if (mode !== "forgot") {
      if (!password) next.password = text.passwordRequired;
      else if (password.length < 8) next.password = text.short;
    }
    if (mode === "signup" || mode === "reset") {
      if (!again) next.again = text.confirmRequired;
      else if (password.length >= 8 && again !== password) next.again = text.mismatch;
    }
    return next;
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const found = problems();
    const fields = Object.keys(found) as Field[];
    if (fields.length > 0) {
      focusField.current = fields[0];
      setFieldErrors(found);
      setNotice({ tone: "error", source: "fields", text: fields.length === 1 ? found[fields[0]] ?? text.fixFields : text.fixFields });
      return;
    }
    const supabase = browserClient();
    if (!supabase) {
      setNotice({ tone: "error", source: "server", text: text.failed });
      return;
    }
    setFieldErrors({});
    setNotice(null);
    setPending(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error?.code === "email_not_confirmed") setNotice({ tone: "ok", source: "server", text: text.confirmMail });
        else if (error) setNotice({ tone: "error", source: "server", text: text.wrong });
        else router.push("/log");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${location.origin}/auth/callback?next=/log` },
        });
        if (error?.code === "user_already_exists") setNotice({ tone: "error", source: "server", text: text.exists });
        else if (error?.code === "email_address_invalid") setNotice({ tone: "error", source: "server", text: text.emailInvalid });
        else if (error?.code === "weak_password") setNotice({ tone: "error", source: "server", text: text.weak });
        else if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") setNotice({ tone: "error", source: "server", text: text.rate });
        else if (error) setNotice({ tone: "error", source: "server", text: text.failed });
        else if (data.user && data.user.identities?.length === 0) setNotice({ tone: "error", source: "server", text: text.exists });
        else if (!data.session) setConfirmedEmail(email.trim());
        else router.push("/log");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${location.origin}/auth/callback?next=/auth/reset`,
        });
        if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") setNotice({ tone: "error", source: "server", text: text.rate });
        else setNotice({ tone: "ok", source: "server", text: text.sent });
      } else {
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          setNotice({ tone: "error", source: "server", text: text.expired });
          return;
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error?.code === "weak_password") setNotice({ tone: "error", source: "server", text: text.weak });
        else if (error) setNotice({ tone: "error", source: "server", text: text.failed });
        else {
          setNotice({ tone: "ok", source: "server", text: text.resetDone });
          router.push("/log");
        }
      }
    } catch {
      setNotice({ tone: "error", source: "server", text: text.failed });
    } finally {
      setPending(false);
    }
  };

  const pendingLabel = { login: text.pendingLogin, signup: text.pendingSignup, forgot: text.pendingForgot, reset: text.pendingReset }[mode];
  const submitLabel = { login: text.submitLogin, signup: text.submitSignup, forgot: text.submitForgot, reset: text.submitReset }[mode];

  return (
    <main className="site-shell log-page">
      <header className="topbar">
        <Link className="brand-lockup" href="/">
          <div className="brand-mark"><BrandLogo size={26} /></div>
          <div className="brand-copy">
            <strong>{text.brand}</strong>
          </div>
        </Link>
        <div className="topbar-spacer" />
        <Link className="source-link log-back" href="/log">{text.back}</Link>
        <button
          className="language-button"
          type="button"
          onClick={() => setLanguage(language === "zh" ? "en" : "zh")}
          aria-label={language === "zh" ? "Switch to English" : "切换到中文"}
        >
          <Languages size={17} />
          {language === "zh" ? "EN" : "中文"}
        </button>
      </header>
      <article className="log-article">
        {confirmedEmail ? (
          <>
            <h1>{text.sentTitle}</h1>
            <p className="auth-notice is-ok" role="status">{text.sentBody(confirmedEmail)}</p>
            <p className="tips-lead">{text.sentHint}</p>
            <Link className="auth-go" href="/login">{text.toLogin}</Link>
          </>
        ) : (
          <>
            <h1>{title}</h1>
            <p className="tips-lead">{lead}</p>
            <form className="auth-form" noValidate onSubmit={submit}>
              {mode !== "reset" && (
                <label>
                  <span>{text.email}</span>
                  <input
                    id="auth-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    inputMode="email"
                    aria-invalid={fieldErrors.email ? true : undefined}
                    aria-describedby={fieldErrors.email ? "auth-email-error" : undefined}
                    value={email}
                    onChange={(event) => edit("email", event.target.value, setEmail)}
                  />
                  {fieldErrors.email && <span className="auth-field-error" id="auth-email-error">{fieldErrors.email}</span>}
                </label>
              )}
              {mode !== "forgot" && (
                <PasswordField
                  id="auth-password"
                  label={text.password}
                  name="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  value={password}
                  error={fieldErrors.password}
                  onChange={(value) => edit("password", value, setPassword)}
                  showLabel={text.showPassword}
                  hideLabel={text.hidePassword}
                />
              )}
              {(mode === "signup" || mode === "reset") && (
                <PasswordField
                  id="auth-again"
                  label={text.confirm}
                  name="confirm"
                  autoComplete="new-password"
                  value={again}
                  error={fieldErrors.again}
                  onChange={(value) => edit("again", value, setAgain)}
                  showLabel={text.showPassword}
                  hideLabel={text.hidePassword}
                />
              )}
              {notice && (
                <p className={`auth-notice is-${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"}>
                  {notice.text}
                </p>
              )}
              <button type="submit" disabled={pending} aria-busy={pending}>
                {pending ? pendingLabel : submitLabel}
              </button>
            </form>
            <p className="log-local auth-links">
              {mode !== "login" && <Link href="/login">{text.toLogin}</Link>}
              {mode !== "signup" && <Link href="/signup">{text.toSignup}</Link>}
              {mode === "login" && <Link href="/forgot">{text.toForgot}</Link>}
            </p>
          </>
        )}
      </article>
    </main>
  );
}

function PasswordField({
  id,
  label,
  name,
  autoComplete,
  value,
  error,
  onChange,
  showLabel,
  hideLabel,
}: {
  id: string;
  label: string;
  name: string;
  autoComplete: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  showLabel: string;
  hideLabel: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label>
      <span>{label}</span>
      <span className="auth-password">
        <input
          id={id}
          type={visible ? "text" : "password"}
          name={name}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <button
          className="auth-eye"
          type="button"
          aria-label={visible ? hideLabel : showLabel}
          aria-pressed={visible}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
      {error && <span className="auth-field-error" id={`${id}-error`}>{error}</span>}
    </label>
  );
}
