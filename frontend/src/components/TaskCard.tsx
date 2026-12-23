import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  SkipForward,
  Send,
  Calendar,
  User,
} from "lucide-react";
import type { StaffReplyCreateInput, StoreType, Task, TaskStatusType } from "../types";

interface TaskCardProps {
  task: Task;
  isCompletedView: boolean;
  onChangeStatus: (taskId: string, status: TaskStatusType, skipReason?: string) => Promise<void>;
  onAddReply: (taskId: string, input: StaffReplyCreateInput) => Promise<void>;
  onCopySuccess: (message: string) => void;
}

const CATEGORY_STYLE: Record<string, string> = {
  通知表: "bg-indigo-50 text-indigo-700 border-indigo-200",
  共有ボード: "bg-sky-50 text-sky-700 border-sky-200",
  サンキューコール: "bg-rose-50 text-rose-700 border-rose-200",
  Google口コミ: "bg-emerald-50 text-emerald-700 border-emerald-200",
  個別LINE: "bg-violet-50 text-violet-700 border-violet-200",
  現状フィードバック: "bg-amber-50 text-amber-700 border-amber-200",
  その他: "bg-slate-50 text-slate-700 border-slate-200",
};

const STORE_STYLE: Record<StoreType, string> = {
  北名古屋: "bg-orange-50 text-orange-700 border-orange-200",
  茶屋: "bg-teal-50 text-teal-700 border-teal-200",
  全体: "bg-slate-100 text-slate-700 border-slate-200",
};

export function TaskCard({
  task,
  isCompletedView,
  onChangeStatus,
  onAddReply,
  onCopySuccess,
}: TaskCardProps) {
  const [copied, setCopied] = useState(false);
  const [expandedText, setExpandedText] = useState(false);
  const [showSkipMenu, setShowSkipMenu] = useState(false);
  const [skipReason, setSkipReason] = useState("公休のため未共有");
  const [showReplies, setShowReplies] = useState(
    task.category === "個別LINE" || task.replies.length > 0
  );
  const [replyText, setReplyText] = useState("");
  const [replyStaff, setReplyStaff] = useState(
    task.target_staff && task.target_staff !== "全員" ? task.target_staff : ""
  );
  const [replyTags, setReplyTags] = useState("");
  const [savingReply, setSavingReply] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const handleCopy = async () => {
    if (!task.line_message) return;
    try {
      await navigator.clipboard.writeText(task.line_message);
      setCopied(true);
      onCopySuccess("LINE展開用テキストをコピーしました");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onCopySuccess("コピーに失敗しました（ブラウザ権限をご確認ください）");
    }
  };

  const handleStatus = async (status: TaskStatusType, reason = "") => {
    setUpdatingStatus(true);
    try {
      await onChangeStatus(task.task_id, status, reason);
      setShowSkipMenu(false);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSaveReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !replyStaff.trim()) return;
    setSavingReply(true);
    try {
      const replyStore: StoreType =
        task.store === "北名古屋" || task.store === "茶屋"
          ? task.store
          : "北名古屋";
      await onAddReply(task.task_id, {
        store: replyStore,
        staff_name: replyStaff.trim(),
        question_context: task.title,
        reply_text: replyText.trim(),
        tags: replyTags.trim(),
      });
      setReplyText("");
      setReplyTags("");
      setShowReplies(true);
    } finally {
      setSavingReply(false);
    }
  };

  const isLongMessage = task.line_message.split("\n").length > 5 || task.line_message.length > 180;

  return (
    <article className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow">
      <div className="flex items-start gap-3">
        {/* 左チェックエリア（Google ToDoライク + 未共有切り分け） */}
        {!isCompletedView ? (
          <div className="mt-0.5 flex flex-col items-center gap-1.5">
            <button
              type="button"
              disabled={updatingStatus}
              onClick={() => handleStatus("共有済")}
              title="完了（共有済）にする"
              className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-slate-300 text-transparent transition hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-600 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5 stroke-[3]" />
            </button>
          </div>
        ) : (
          <div className="mt-0.5">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                task.status === "共有済"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {task.status}
            </span>
          </div>
        )}

        {/* 本文エリア */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold leading-snug text-slate-900">
                {task.title}
              </h3>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 font-medium ${
                    STORE_STYLE[task.store]
                  }`}
                >
                  {task.store === "全体" ? "全店舗" : task.store}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 font-medium ${
                    CATEGORY_STYLE[task.category] ?? CATEGORY_STYLE["その他"]
                  }`}
                >
                  {task.category}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Calendar className="h-3 w-3" />
                  {task.target_date}
                </span>
                {task.target_staff && (
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <User className="h-3 w-3" />
                    {task.target_staff}
                  </span>
                )}
              </div>
            </div>

            {/* 右アクション（共有済・未共有の明示ボタン / 復元ボタン） */}
            <div className="flex flex-wrap items-center gap-1.5">
              {!isCompletedView ? (
                <>
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => handleStatus("共有済")}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    共有済
                  </button>
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => setShowSkipMenu((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 transition hover:bg-amber-100 disabled:opacity-50"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    未共有
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatus("未対応")}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  未対応に戻す
                </button>
              )}
            </div>
          </div>

          {/* 処理済み情報 */}
          {isCompletedView && (task.completed_at || task.skip_reason) && (
            <div className="mt-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
              {task.completed_at && <span>記録日時：{task.completed_at}</span>}
              {task.skip_reason && (
                <span className="ml-3">理由：{task.skip_reason}</span>
              )}
            </div>
          )}

          {/* 未共有（スキップ）理由入力ポップオーバー */}
          {showSkipMenu && !isCompletedView && (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
              <p className="mb-2 text-xs font-medium text-amber-900">
                未共有（スキップ）として記録する理由
              </p>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {["公休のため未共有", "時間帯合わず後日展開", "対象者不在"].map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSkipReason(preset)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                        skipReason === preset
                          ? "border-amber-500 bg-amber-200/70 font-medium text-amber-950"
                          : "border-amber-200 bg-white text-amber-800 hover:bg-amber-100"
                      }`}
                    >
                      {preset}
                    </button>
                  )
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={skipReason}
                  onChange={(e) => setSkipReason(e.target.value)}
                  placeholder="理由を入力（任意）"
                  className="min-w-[180px] flex-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => handleStatus("未共有", skipReason)}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  未共有で消す
                </button>
                <button
                  type="button"
                  onClick={() => setShowSkipMenu(false)}
                  className="rounded-lg px-2 py-1.5 text-xs text-slate-600 hover:bg-amber-100"
                >
                  キャンセル
                </button>
              </div>
            </div>
          )}

          {/* LINE展開用テキスト */}
          {task.line_message && (
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  LINE展開用テキスト
                </span>
                <div className="flex items-center gap-1.5">
                  {task.drive_url && (
                    <a
                      href={task.drive_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-brand-blue transition hover:bg-blue-100"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Driveを開く
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleCopy}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      copied
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3 w-3" />
                        コピー済
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        コピー
                      </>
                    )}
                  </button>
                </div>
              </div>

              <pre
                className={`whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-slate-700 ${
                  !expandedText && isLongMessage ? "line-clamp-5" : ""
                }`}
              >
                {task.line_message}
              </pre>

              {isLongMessage && (
                <button
                  type="button"
                  onClick={() => setExpandedText((v) => !v)}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                >
                  {expandedText ? (
                    <>
                      <ChevronUp className="h-3.5 w-3.5" />
                      折りたたむ
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-3.5 w-3.5" />
                      全文を表示
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Driveリンク（本文なしの場合でも表示） */}
          {!task.line_message && task.drive_url && (
            <div className="mt-2.5">
              <a
                href={task.drive_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-brand-blue hover:bg-blue-100"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Driveフォルダ / 資料を開く
              </a>
            </div>
          )}

          {/* スタッフ返信セクション */}
          <div className="mt-2.5">
            <button
              type="button"
              onClick={() => setShowReplies((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
            >
              <MessageSquare className="h-3.5 w-3.5 text-violet-600" />
              <span>
                スタッフ返信メモ・履歴（{task.replies.length}件）
              </span>
              {showReplies ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showReplies && (
              <div className="mt-2 space-y-2.5 rounded-xl border border-violet-100 bg-violet-50/40 p-3">
                {task.replies.length > 0 && (
                  <div className="space-y-2">
                    {task.replies.map((r) => (
                      <div
                        key={r.reply_id}
                        className="rounded-lg border border-violet-100 bg-white p-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1 text-slate-500">
                          <span className="font-semibold text-slate-800">
                            {r.staff_name}（{r.store}）
                          </span>
                          <span>{r.reply_date}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-slate-700">
                          {r.reply_text}
                        </p>
                        {r.tags && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {r.tags
                              .split(",")
                              .map((t) => t.trim())
                              .filter(Boolean)
                              .map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-medium text-violet-700"
                                >
                                  #{tag}
                                </span>
                              ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSaveReply} className="space-y-2">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={replyStaff}
                      onChange={(e) => setReplyStaff(e.target.value)}
                      placeholder="スタッフ名（例: 高橋）"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-brand-blue focus:outline-none"
                    />
                    <input
                      type="text"
                      value={replyTags}
                      onChange={(e) => setReplyTags(e.target.value)}
                      placeholder="タグ（カンマ区切り・任意）"
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-brand-blue focus:outline-none"
                    />
                  </div>
                  <textarea
                    required
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="スタッフからの返信内容を入力して保存すると、スプレッドシートへ蓄積され次回の質問・フィードバック作成時に参照されます。"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-brand-blue focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingReply}
                      className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-violet-700 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3" />
                      {savingReply ? "保存中..." : "返信を保存"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
