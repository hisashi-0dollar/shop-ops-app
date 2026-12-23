import { useState } from "react";
import {
  FileSpreadsheet,
  KeyRound,
  Play,
  PlayCircle,
  RefreshCw,
  Terminal,
} from "lucide-react";
import type { JobDefinition, JobLog, JobStatusType } from "../types";

interface AutomationPanelProps {
  jobs: JobDefinition[];
  logs: JobLog[];
  runningJobId: string | null;
  isGasMode: boolean;
  onRunJob: (jobId: string) => Promise<void>;
  onRunJob3Csv: (csvPath: string) => Promise<void>;
  onOpenLoginBrowser: (target: "aupos" | "kutikomi" | "shared_board") => Promise<void>;
  onRefreshLogs: () => Promise<void>;
}

const LOG_BADGE: Record<JobStatusType, string> = {
  成功: "bg-emerald-100 text-emerald-800",
  警告: "bg-amber-100 text-amber-800",
  エラー: "bg-rose-100 text-rose-800",
  実行中: "bg-blue-100 text-blue-800",
  未実装: "bg-slate-200 text-slate-700",
};

export function AutomationPanel({
  jobs,
  logs,
  runningJobId,
  isGasMode,
  onRunJob,
  onRunJob3Csv,
  onOpenLoginBrowser,
  onRefreshLogs,
}: AutomationPanelProps) {
  const isBusy = runningJobId !== null || isGasMode;
  const [csvPath, setCsvPath] = useState("");
  const [openingTarget, setOpeningTarget] = useState<string | null>(null);

  const handleOpenBrowser = async (target: "aupos" | "kutikomi" | "shared_board") => {
    setOpeningTarget(target);
    try {
      await onOpenLoginBrowser(target);
    } finally {
      setOpeningTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* ヘッダー・一括実行 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            データ収集・生成 実行パネル
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {isGasMode
              ? "GitHub Pages（スマホ・外出先）表示モードです。処理1〜7は社用PCの run_jobs_only.bat またはローカル画面から実行し、ここで最新の実行ログを確認できます。"
              : "処理1〜7すべて接続済みです。GoogleサービスアカウントJSONを配置するとスプレッドシート読取・通知表Drive格納・双方向同期が動作します。"}
          </p>
        </div>

        {!isGasMode && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onRunJob("batch_all")}
            className="inline-flex items-center gap-2 rounded-full bg-brand-blue px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-brand-blue-hover disabled:opacity-50"
          >
            <PlayCircle className="h-4 w-4" />
            {runningJobId === "batch_all" ? "一括実行中..." : "処理1〜7を一括実行"}
          </button>
        )}
      </div>

      {/* 専用Chromeプロファイル ログイン導線（社用PCローカル時のみ表示） */}
      {!isGasMode && (
      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <KeyRound className="h-4 w-4 text-brand-blue" />
              専用Chromeプロファイル ログイン（初回・セッション切れ時）
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
              普段使いのChromeとは別の専用プロファイルを使用します。auPOSは約1時間でセッションが切れるため、警告ログが出た際は再ログインし、<strong>ウィンドウを閉じてから</strong>処理を実行してください（共有ボードはログイン不要）。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={openingTarget !== null}
              onClick={() => handleOpenBrowser("aupos")}
              className="rounded-full border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-medium text-brand-blue transition hover:bg-blue-100 disabled:opacity-50"
            >
              {openingTarget === "aupos" ? "起動中..." : "auPOS を開く"}
            </button>
            <button
              type="button"
              disabled={openingTarget !== null}
              onClick={() => handleOpenBrowser("kutikomi")}
              className="rounded-full border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-medium text-brand-blue transition hover:bg-blue-100 disabled:opacity-50"
            >
              {openingTarget === "kutikomi" ? "起動中..." : "口コミコムを開く"}
            </button>
            <button
              type="button"
              disabled={openingTarget !== null}
              onClick={() => handleOpenBrowser("shared_board")}
              className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              共有ボード確認
            </button>
          </div>
        </div>
      </div>
      )}

      {/* 処理1〜7カード */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {jobs.map((job) => (
          <div
            key={job.job_id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-brand-blue">
                    {job.order}
                  </span>
                  {job.name}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    job.implemented
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {job.implemented ? "実行可能" : `Phase ${job.phase} 予定`}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {job.description}
              </p>

              {/* 処理3: 手動ダウンロードCSVからExcel更新＋bat実行 */}
              {!isGasMode && job.job_id === "job3" && (
                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <div className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-600">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                    手元のCSVを直接指定してExcel更新＆同期bat実行
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={csvPath}
                      onChange={(e) => setCsvPath(e.target.value)}
                      placeholder="例: C:\Users\takada\Desktop\■売上明細データ...csv"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] focus:border-brand-blue focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={isBusy || !csvPath.trim()}
                      onClick={() => onRunJob3Csv(csvPath.trim())}
                      className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      CSV取込
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
              <span className="text-[11px] text-slate-400">
                カテゴリ: {job.category}
              </span>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onRunJob(job.job_id)}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Play className="h-3 w-3 text-brand-blue" />
                {isGasMode
                  ? "社用PCで実行"
                  : runningJobId === job.job_id
                  ? "実行中..."
                  : job.implemented
                  ? "実行"
                  : "テスト実行"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 実行ログエリア */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Terminal className="h-4 w-4 text-slate-500" />
            実行ログ
          </div>
          <button
            type="button"
            onClick={onRefreshLogs}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3 w-3" />
            更新
          </button>
        </div>

        <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
          {logs.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-400">
              実行ログはまだありません。
            </p>
          ) : (
            logs.map((log) => (
              <div key={log.log_id} className="px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        LOG_BADGE[log.status]
                      }`}
                    >
                      {log.status}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {log.job_name}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {log.started_at}
                  </span>
                </div>
                {log.summary && (
                  <p className="mt-1 text-slate-600">{log.summary}</p>
                )}
                {log.error_detail && (
                  <p className="mt-1 whitespace-pre-wrap rounded bg-rose-50 px-2 py-1 text-rose-700">
                    {log.error_detail}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
