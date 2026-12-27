import { useEffect, useMemo, useState } from "react";
import { Calendar, SkipForward, X } from "lucide-react";
import type { Task } from "../types";

interface BulkSkipModalProps {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  filterLabel: string;
  onBulkSkip: (taskIds: string[], skipReason: string) => Promise<void>;
}

const REASON_PRESETS = [
  "公休のため未共有",
  "時間帯合わず後日展開",
  "対象者不在",
  "業務多忙のため未共有",
];

function formatDateLabel(isoDate: string): string {
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return isoDate;
  return `${Number(m[2])}/${Number(m[3])}（${m[1]}-${m[2]}-${m[3]}）`;
}

export function BulkSkipModal({
  open,
  onClose,
  tasks,
  filterLabel,
  onBulkSkip,
}: BulkSkipModalProps) {
  // 日付ごとの未対応タスク件数を集計（新しい日付順）
  const dateGroups = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      const d = (t.target_date || "").slice(0, 10) || "日付なし";
      const list = map.get(d) ?? [];
      list.push(t);
      map.set(d, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [tasks]);

  const [selectedDate, setSelectedDate] = useState<string>("");
  const [reason, setReason] = useState<string>(REASON_PRESETS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // モーダルを開いたときにデフォルト日付を最新日付へ設定
  useEffect(() => {
    if (!open) return;
    setErrorMsg("");
    if (dateGroups.length > 0) {
      setSelectedDate(dateGroups[0][0]);
    } else {
      setSelectedDate("");
    }
    setReason(REASON_PRESETS[0]);
  }, [open, dateGroups]);

  const targetTasks = useMemo(() => {
    if (!selectedDate) return [];
    if (selectedDate === "__ALL__") return tasks;
    return tasks.filter((t) => (t.target_date || "").slice(0, 10) === selectedDate);
  }, [tasks, selectedDate]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetTasks.length === 0) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      await onBulkSkip(
        targetTasks.map((t) => t.task_id),
        reason.trim()
      );
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "一括更新中にエラーが発生しました"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <SkipForward className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                未共有（スキップ）を一括実行
              </h3>
              <p className="text-[11px] text-slate-500">
                対象範囲：{filterLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {/* 1. 対象日の選択 */}
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-slate-500" />
              1. どの日付のタスクを「未共有」にしますか？
            </label>

            {dateGroups.length > 0 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {dateGroups.map(([d, list]) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDate(d)}
                    className={`rounded-full border px-3 py-1 text-xs transition ${
                      selectedDate === d
                        ? "border-amber-500 bg-amber-100 font-semibold text-amber-950"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {formatDateLabel(d)}：{list.length}件
                  </button>
                ))}
                {dateGroups.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate("__ALL__")}
                    className={`rounded-full border px-3 py-1 text-xs transition ${
                      selectedDate === "__ALL__"
                        ? "border-amber-500 bg-amber-100 font-semibold text-amber-950"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    すべての日付：{tasks.length}件
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">日付を直接指定：</span>
              <input
                type="date"
                value={selectedDate === "__ALL__" ? "" : selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* 2. 理由の選択・自由記載 */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              2. 未共有の理由（選択または自由記載）
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {REASON_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition ${
                    reason === preset
                      ? "border-amber-500 bg-amber-200/70 font-medium text-amber-950"
                      : "border-amber-200 bg-amber-50/50 text-amber-900 hover:bg-amber-100"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="理由を入力（例：公休のため未共有）"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-amber-400 focus:outline-none"
            />
          </div>

          {/* 3. 対象タスクのプレビュー */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">対象タスク</span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                {targetTasks.length}件
              </span>
            </div>
            {targetTasks.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                選択した日付に該当する未対応タスクはありません。
              </p>
            ) : (
              <ul className="max-h-32 space-y-1 overflow-y-auto text-[11px] text-slate-600">
                {targetTasks.slice(0, 10).map((t) => (
                  <li key={t.task_id} className="truncate">
                    ・[{t.store}] {t.title}
                  </li>
                ))}
                {targetTasks.length > 10 && (
                  <li className="text-slate-400">
                    …ほか {targetTasks.length - 10}件
                  </li>
                )}
              </ul>
            )}
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {errorMsg}
            </p>
          )}

          {/* フッターボタン */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={submitting || targetTasks.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <SkipForward className="h-3.5 w-3.5" />
              {submitting
                ? "一括処理中..."
                : `${targetTasks.length}件を一括で未共有にする`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
