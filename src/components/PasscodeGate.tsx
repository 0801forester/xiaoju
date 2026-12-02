import { useState, type FormEvent } from "react";
import {
  hasCustomPasscode,
  resetToDefaultPasscode,
  saveUnlockState,
  updateCustomPasscode,
  verifyPasscode,
} from "../utils/passcode";
import { CloseIcon, EyeIcon, KeyIcon, LockIcon } from "./icons";
import { cn } from "../utils/cn";

interface PasscodeGateProps {
  onUnlock: () => void;
}

export function PasscodeGate({ onUnlock }: PasscodeGateProps) {
  const [passcode, setPasscode] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!passcode.trim() || checking) {
      if (!passcode.trim()) setError("请输入访问密码");
      return;
    }

    setChecking(true);
    setError("");
    try {
      const ok = await verifyPasscode(passcode);
      if (ok) {
        saveUnlockState();
        setPasscode("");
        onUnlock();
      } else {
        setError("密码不正确，请重新输入");
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-paper px-5 py-12 text-ink">
      <div className="w-full max-w-[360px] xj-anim-up">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-[42px] w-[42px] items-center justify-center rounded-[4px] bg-klein font-serif text-[20px] text-paper shadow-[0_10px_24px_-12px_rgba(29,53,135,0.75)]">
            句
          </div>
          <p className="mt-4 text-[9px] uppercase tracking-[0.28em] text-ink/35">
            XiaoJu · Private Archive
          </p>
          <h1 className="mt-2 font-serif text-[22px] font-normal tracking-[0.04em] text-ink">
            私人句集，凭密码进入
          </h1>
          <p className="mt-2 text-[11px] leading-relaxed tracking-[0.04em] text-ink/45">
            验证通过后将记住本机解锁状态，刷新页面无需重复输入。
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-7 rounded-[4px] border border-ink/[0.1] bg-white/55 p-6 shadow-[0_20px_50px_-32px_rgba(28,25,23,0.35)]"
        >
          <label
            htmlFor="gate-passcode"
            className="flex items-center gap-1.5 text-[10.5px] tracking-[0.06em] text-ink/60"
          >
            <LockIcon size={12} className="text-klein/75" />
            访问密码
          </label>

          <div className="relative mt-2.5">
            <input
              id="gate-passcode"
              type={revealed ? "text" : "password"}
              value={passcode}
              onChange={(event) => {
                setPasscode(event.target.value);
                if (error) setError("");
              }}
              autoFocus
              autoComplete="current-password"
              placeholder="输入访问密码"
              aria-invalid={Boolean(error)}
              className={cn(
                "h-[42px] w-full rounded-[4px] border bg-paper/90 pl-3.5 pr-10 text-[13px] tracking-[0.08em] text-ink outline-none transition-colors placeholder:tracking-[0.04em] placeholder:text-ink/28",
                error
                  ? "border-[#9B2C2C]/60 focus:border-[#9B2C2C]"
                  : "border-ink/12 focus:border-klein/55",
              )}
            />
            <button
              type="button"
              onClick={() => setRevealed((prev) => !prev)}
              aria-label={revealed ? "隐藏密码" : "显示密码"}
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[3px] text-ink/35 transition-colors hover:text-ink/75"
            >
              <EyeIcon size={14} />
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-2 text-[11px] tracking-[0.03em] text-[#9B2C2C]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={checking}
            className="mt-5 flex h-[42px] w-full items-center justify-center rounded-[4px] bg-klein text-[12px] tracking-[0.08em] text-paper shadow-[0_8px_20px_-10px_rgba(29,53,135,0.7)] transition-colors hover:bg-klein-deep disabled:opacity-60"
          >
            {checking ? "验证中…" : "解锁进入"}
          </button>
        </form>

        <p className="mt-5 text-center text-[10px] tracking-[0.05em] text-ink/35">
          所有书摘仅保存在当前浏览器本地 · 不上传云端
        </p>
      </div>
    </div>
  );
}

interface PasscodeModalProps {
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function PasscodeModal({ onClose, onSuccess }: PasscodeModalProps) {
  const [currentPass, setCurrentPass] = useState("");
  const [nextPass, setNextPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isCustom = hasCustomPasscode();

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    if (!currentPass.trim()) {
      setError("请先输入当前密码");
      return;
    }
    if (nextPass.trim().length < 4) {
      setError("新密码至少需要 4 位字符");
      return;
    }
    if (nextPass.trim() !== confirmPass.trim()) {
      setError("两次输入的新密码不一致");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const result = await updateCustomPasscode(currentPass, nextPass);
      if (!result.ok) {
        setError(result.error ?? "修改失败，请重试");
        return;
      }
      setCurrentPass("");
      setNextPass("");
      setConfirmPass("");
      onSuccess("访问密码已更新，仅以哈希保存在本地");
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (!currentPass.trim()) {
      setError("请先输入当前密码以确认恢复默认设置");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const valid = await verifyPasscode(currentPass);
      if (!valid) {
        setError("当前密码不正确");
        return;
      }
      if (resetToDefaultPasscode()) {
        onSuccess("已恢复为初始访问密码");
        onClose();
      } else {
        setError("浏览器禁用了本地存储，无法重置");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[3px] xj-anim-fade"
      role="dialog"
      aria-modal="true"
      aria-label="修改访问密码"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[380px] rounded-[4px] border border-ink/12 bg-paper p-6 text-ink shadow-[0_24px_60px_-24px_rgba(28,25,23,0.45)] xj-anim-modal">
        <div className="flex items-center justify-between border-b border-ink/[0.08] pb-3.5">
          <div className="flex items-center gap-2">
            <KeyIcon size={14} className="text-klein" />
            <h2 className="font-serif text-[15px] tracking-[0.04em] text-ink">
              修改访问密码
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="flex h-7 w-7 items-center justify-center rounded-[4px] text-ink/40 transition-colors hover:text-ink"
          >
            <CloseIcon size={13} />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="pass-current"
              className="block text-[10.5px] tracking-[0.04em] text-ink/60"
            >
              当前密码
            </label>
            <input
              id="pass-current"
              type="password"
              value={currentPass}
              onChange={(event) => {
                setCurrentPass(event.target.value);
                if (error) setError("");
              }}
              autoFocus
              autoComplete="current-password"
              className="mt-1.5 h-[38px] w-full rounded-[4px] border border-ink/12 bg-white/75 px-3 text-[12px] tracking-[0.06em] text-ink outline-none focus:border-klein/55"
            />
          </div>

          <div>
            <label
              htmlFor="pass-next"
              className="block text-[10.5px] tracking-[0.04em] text-ink/60"
            >
              新密码（至少 4 位）
            </label>
            <input
              id="pass-next"
              type="password"
              value={nextPass}
              onChange={(event) => {
                setNextPass(event.target.value);
                if (error) setError("");
              }}
              autoComplete="new-password"
              className="mt-1.5 h-[38px] w-full rounded-[4px] border border-ink/12 bg-white/75 px-3 text-[12px] tracking-[0.06em] text-ink outline-none focus:border-klein/55"
            />
          </div>

          <div>
            <label
              htmlFor="pass-confirm"
              className="block text-[10.5px] tracking-[0.04em] text-ink/60"
            >
              确认新密码
            </label>
            <input
              id="pass-confirm"
              type="password"
              value={confirmPass}
              onChange={(event) => {
                setConfirmPass(event.target.value);
                if (error) setError("");
              }}
              autoComplete="new-password"
              className="mt-1.5 h-[38px] w-full rounded-[4px] border border-ink/12 bg-white/75 px-3 text-[12px] tracking-[0.06em] text-ink outline-none focus:border-klein/55"
            />
          </div>

          {error && (
            <p role="alert" className="text-[11px] tracking-[0.03em] text-[#9B2C2C]">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            {isCustom ? (
              <button
                type="button"
                onClick={handleResetDefault}
                disabled={saving}
                className="text-[10.5px] tracking-[0.04em] text-ink/45 underline decoration-ink/20 underline-offset-4 transition-colors hover:text-klein"
              >
                恢复初始密码
              </button>
            ) : (
              <span className="text-[10px] tracking-[0.04em] text-ink/35">
                仅保存哈希在本地
              </span>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-[34px] rounded-[4px] border border-ink/12 px-3 text-[11px] tracking-[0.04em] text-ink/60 transition-colors hover:text-ink"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-[34px] rounded-[4px] bg-klein px-4 text-[11px] tracking-[0.06em] text-paper transition-colors hover:bg-klein-deep disabled:opacity-60"
              >
                {saving ? "保存中…" : "保存新密码"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
