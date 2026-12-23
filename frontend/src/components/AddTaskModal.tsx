import { useEffect, useState } from "react";
import { X } from "lucide-react";
import {
  CATEGORIES,
  type CategoryType,
  type StoreType,
  type TaskCreateInput,
} from "../types";

interface AddTaskModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (input: TaskCreateInput) => Promise<void>;
  defaultStore: StoreType;
}

export function AddTaskModal({
  open,
  onClose,
  onCreate,
  defaultStore,
}: AddTaskModalProps) {
  const [title, setTitle] = useState("");
  const [store, setStore] = useState<StoreType>(defaultStore);
  const [category, setCategory] = useState<CategoryType>("その他");
  const [targetStaff, setTargetStaff] = useState("");
  const [lineMessage, setLineMessage] = useState("");
  const [driveUrl, setDriveUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setStore(defaultStore);
    }
  }, [open, defaultStore]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onCreate({
        title: title.trim(),
        store,
        category,
        target_staff: targetStaff.trim(),
        line_message: lineMessage,
        drive_url: driveUrl.trim(),
        source_job: "manual",
      });
      setTitle("");
      setTargetStaff("");
      setLineMessage("");
      setDriveUrl("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-base font-semibold text-slate-900">タスクを追加</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 p-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              タイトル <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例: 共有ボード未確認チェック（12/23）"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                対象店舗
              </label>
              <select
                value={store}
                onChange={(e) => setStore(e.target.value as StoreType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none"
              >
                <option value="全体">全店舗</option>
                <option value="北名古屋">北名古屋</option>
                <option value="茶屋">茶屋</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                カテゴリ
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryType)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              対象スタッフ（任意）
            </label>
            <input
              type="text"
              value={targetStaff}
              onChange={(e) => setTargetStaff(e.target.value)}
              placeholder="例: 全員 / 佐藤, 鈴木"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              LINE展開用テキスト
            </label>
            <textarea
              rows={4}
              value={lineMessage}
              onChange={(e) => setLineMessage(e.target.value)}
              placeholder="コピーしてそのまま送信できる本文を入力"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              GoogleドライブURL（任意）
            </label>
            <input
              type="url"
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-blue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-brand-blue px-5 py-2 text-sm font-medium text-white transition hover:bg-brand-blue-hover disabled:opacity-50"
            >
              {submitting ? "追加中..." : "追加する"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
