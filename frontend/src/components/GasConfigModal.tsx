import { useEffect, useState } from "react";
import { KeyRound, X } from "lucide-react";
import { getGasConfig, saveGasConfig } from "../api";

interface GasConfigModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  errorMessage?: string;
}

export function GasConfigModal({
  open,
  onClose,
  onSaved,
  errorMessage,
}: GasConfigModalProps) {
  const [url, setUrl] = useState("");
  const [passcode, setPasscode] = useState("");

  useEffect(() => {
    if (open) {
      const cfg = getGasConfig();
      setUrl(cfg.url);
      setPasscode(cfg.passcode);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    saveGasConfig(url.trim(), passcode);
    onSaved();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <KeyRound className="h-4 w-4 text-brand-blue" />
            Googleスプレッドシート接続設定
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          {errorMessage && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              {errorMessage}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              GAS ウェブアプリURL <span className="text-rose-500">*</span>
            </label>
            <input
              type="url"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              パスコード（合言葉）
            </label>
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="GASの APP_PASSCODE に設定した文字列"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
            />
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            入力内容はこの端末のブラウザ内にのみ保存され、GitHub上には公開されません。
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              閉じる
            </button>
            <button
              type="submit"
              className="rounded-full bg-brand-blue px-5 py-2 text-xs font-medium text-white transition hover:bg-brand-blue-hover"
            >
              接続して保存
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
