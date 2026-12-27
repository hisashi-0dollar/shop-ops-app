import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Inbox, Plus, RotateCcw, SkipForward } from "lucide-react";
import { api, GasAuthError, getGasConfig, IS_GAS_MODE } from "./api";
import { AddTaskModal } from "./components/AddTaskModal";
import { AutomationPanel } from "./components/AutomationPanel";
import { BulkSkipModal } from "./components/BulkSkipModal";
import { GasConfigModal } from "./components/GasConfigModal";
import { Header } from "./components/Header";
import { Sidebar } from "./components/Sidebar";
import { TaskCard } from "./components/TaskCard";
import {
  STORES,
  type CategoryType,
  type JobDefinition,
  type JobLog,
  type StaffReplyCreateInput,
  type StoreType,
  type SyncStatus,
  type Task,
  type TaskCreateInput,
  type TaskStatusType,
  type ViewMode,
} from "./types";

interface ToastState {
  message: string;
  undoTaskId?: string;
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("active");
  const [selectedStore, setSelectedStore] = useState<StoreType>("全体");
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | "すべて">("すべて");
  const [completedFilter, setCompletedFilter] = useState<"all" | "共有済" | "未共有">("all");
  const [search, setSearch] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [bulkSkipModalOpen, setBulkSkipModalOpen] = useState(false);
  const [gasModalOpen, setGasModalOpen] = useState(
    () => IS_GAS_MODE && !getGasConfig().url
  );
  const [gasErrorMsg, setGasErrorMsg] = useState("");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [counts, setCounts] = useState({
    未対応: 0,
    共有済: 0,
    未共有: 0,
    合計: 0,
    返信履歴: 0,
  });
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [syncing, setSyncing] = useState(false);

  const [jobs, setJobs] = useState<JobDefinition[]>([]);
  const [logs, setLogs] = useState<JobLog[]>([]);
  const [runningJobId, setRunningJobId] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, undoTaskId?: string) => {
    setToast({ message, undoTaskId });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.undoTaskId ? 5000 : 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadMeta = useCallback(async () => {
    try {
      const h = await api.health();
      setCounts(h.counts);
      setSyncStatus(h.sheets);
      setGasErrorMsg("");
    } catch (err) {
      if (err instanceof GasAuthError) {
        setGasErrorMsg(err.message);
        setGasModalOpen(true);
      }
    }
  }, []);

  const loadTasks = useCallback(async () => {
    setLoadingTasks(true);
    setErrorMsg("");
    try {
      if (viewMode === "active") {
        const data = await api.listTasks({
          store: selectedStore,
          category: selectedCategory,
          status: "未対応",
          search,
        });
        setTasks(data);
      } else if (viewMode === "completed") {
        if (completedFilter === "all") {
          const data = await api.listTasks({
            store: selectedStore,
            category: selectedCategory,
            include_completed: true,
            search,
          });
          setTasks(data.filter((t) => t.status !== "未対応"));
        } else {
          const data = await api.listTasks({
            store: selectedStore,
            category: selectedCategory,
            status: completedFilter,
            search,
          });
          setTasks(data);
        }
      }
    } catch (err) {
      if (err instanceof GasAuthError) {
        setGasErrorMsg(err.message);
        setGasModalOpen(true);
        setErrorMsg("Googleスプレッドシート接続設定（GAS URL / パスコード）を入力してください。");
      } else {
        setErrorMsg(
          err instanceof Error
            ? `データ取得に失敗しました: ${err.message}`
            : "データ取得に失敗しました"
        );
      }
    } finally {
      setLoadingTasks(false);
    }
  }, [viewMode, selectedStore, selectedCategory, completedFilter, search]);

  const loadJobsAndLogs = useCallback(async () => {
    try {
      const [j, l] = await Promise.all([api.listJobs(), api.listJobLogs(50)]);
      setJobs(j);
      setLogs(l);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadMeta();
    loadJobsAndLogs();
  }, [loadMeta, loadJobsAndLogs]);

  useEffect(() => {
    if (viewMode !== "jobs") {
      loadTasks();
    }
  }, [viewMode, loadTasks]);

  const handleCreateTask = async (input: TaskCreateInput) => {
    await api.createTask(input);
    showToast("タスクを追加しました");
    await Promise.all([loadTasks(), loadMeta()]);
  };

  const handleChangeStatus = async (
    taskId: string,
    status: TaskStatusType,
    skipReason = ""
  ) => {
    await api.changeStatus(taskId, status, skipReason);
    if (status === "共有済") {
      showToast("「共有済」として完了しました", taskId);
    } else if (status === "未共有") {
      showToast("「未共有（スキップ）」として記録しました", taskId);
    } else {
      showToast("タスクを未対応に戻しました");
    }
    await Promise.all([loadTasks(), loadMeta()]);
  };

  const handleBulkSkip = async (taskIds: string[], skipReason: string) => {
    const res = await api.bulkChangeStatus(taskIds, "未共有", skipReason);
    showToast(`${res.updated_count}件を一括で「未共有」にしました`);
    await Promise.all([loadTasks(), loadMeta()]);
  };

  const handleAddReply = async (
    taskId: string,
    input: StaffReplyCreateInput
  ) => {
    await api.createReply(taskId, input);
    showToast("スタッフの返信を保存しました");
    await Promise.all([loadTasks(), loadMeta()]);
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await api.triggerSync();
      showToast(result.message);
      await Promise.all([loadMeta(), loadTasks(), loadJobsAndLogs()]);
    } catch (err) {
      showToast(
        err instanceof Error ? `同期エラー: ${err.message}` : "同期に失敗しました"
      );
    } finally {
      setSyncing(false);
    }
  };

  const handleRunJob = async (jobId: string) => {
    setRunningJobId(jobId);
    try {
      const res = await api.runJob(jobId);
      const first = res.logs[0];
      showToast(
        jobId === "batch_all"
          ? `処理1〜7を実行しました（タスク追加 ${res.tasks_created}件）`
          : first
          ? `${first.job_name}: ${first.status}`
          : "実行が完了しました"
      );
      await Promise.all([loadJobsAndLogs(), loadTasks(), loadMeta()]);
    } catch (err) {
      showToast(
        err instanceof Error ? `実行エラー: ${err.message}` : "実行に失敗しました"
      );
    } finally {
      setRunningJobId(null);
    }
  };

  const handleRunJob3Csv = async (csvPath: string) => {
    setRunningJobId("job3");
    try {
      const res = await api.runJob3WithCsv(csvPath);
      const first = res.logs[0];
      showToast(
        first ? `CSV取込・更新: ${first.status}` : "CSV取込を実行しました"
      );
      await Promise.all([loadJobsAndLogs(), loadMeta()]);
    } catch (err) {
      showToast(
        err instanceof Error ? `実行エラー: ${err.message}` : "実行に失敗しました"
      );
    } finally {
      setRunningJobId(null);
    }
  };

  const handleOpenLoginBrowser = async (
    target: "aupos" | "kutikomi" | "shared_board"
  ) => {
    try {
      const res = await api.openLoginBrowser(target);
      showToast(res.message);
    } catch (err) {
      showToast(
        err instanceof Error
          ? `ブラウザ起動エラー: ${err.message}`
          : "ブラウザ起動に失敗しました"
      );
    }
  };

  return (
    <div className="flex h-screen flex-col bg-brand-surface">
      <Header
        search={search}
        onSearchChange={setSearch}
        syncStatus={syncStatus}
        syncing={syncing}
        isGasMode={IS_GAS_MODE}
        onSync={handleSync}
        onOpenSettings={() => {
          setGasErrorMsg("");
          setGasModalOpen(true);
        }}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          selectedStore={selectedStore}
          onStoreChange={setSelectedStore}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          onOpenAddModal={() => setAddModalOpen(true)}
          counts={counts}
        />

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl">
            {viewMode === "jobs" ? (
              <AutomationPanel
                jobs={jobs}
                logs={logs}
                runningJobId={runningJobId}
                isGasMode={IS_GAS_MODE}
                onRunJob={handleRunJob}
                onRunJob3Csv={handleRunJob3Csv}
                onOpenLoginBrowser={handleOpenLoginBrowser}
                onRefreshLogs={loadJobsAndLogs}
              />
            ) : (
              <>
                {/* 店舗タブバー（上部でもワンタップ切替可能） */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex rounded-full border border-slate-200 bg-white p-1 shadow-sm">
                    {STORES.map((s) => (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => setSelectedStore(s.value)}
                        className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                          selectedStore === s.value
                            ? "bg-brand-blue text-white shadow-sm"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>

                  {viewMode === "active" ? (
                    <button
                      type="button"
                      onClick={() => setAddModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue px-4 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-brand-blue-hover sm:hidden"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      タスク追加
                    </button>
                  ) : (
                    <div className="inline-flex rounded-full border border-slate-200 bg-white p-1 text-xs">
                      {(["all", "共有済", "未共有"] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setCompletedFilter(f)}
                          className={`rounded-full px-3 py-1 font-medium transition ${
                            completedFilter === f
                              ? "bg-slate-800 text-white"
                              : "text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {f === "all" ? "すべて" : f}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 見出し */}
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {viewMode === "active" ? "未対応タスク" : "処理済み履歴"}
                      {selectedStore !== "全体" && (
                        <span className="ml-2 text-sm font-medium text-slate-500">
                          — {selectedStore}
                        </span>
                      )}
                      {selectedCategory !== "すべて" && (
                        <span className="ml-2 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-brand-blue">
                          {selectedCategory}
                        </span>
                      )}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {viewMode === "active"
                        ? "「共有済」または「未共有（スキップ）」をチェックすると一覧から消え、記録へ反映されます。"
                        : "共有済・未共有の記録一覧です。「未対応に戻す」で再表示できます。"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {viewMode === "active" && tasks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setBulkSkipModalOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 shadow-sm transition hover:bg-amber-100"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        一括で未共有にする
                      </button>
                    )}
                    <span className="text-xs font-medium text-slate-500">
                      {tasks.length}件
                    </span>
                  </div>
                </div>

                {/* 絞り込み中インジケーター & ワンタップ解除 */}
                {(selectedStore !== "全体" ||
                  selectedCategory !== "すべて" ||
                  search.trim() !== "") && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2 text-xs text-slate-700">
                    <span>
                      絞り込み中：
                      {selectedStore !== "全体" && (
                        <strong className="ml-1">{selectedStore}</strong>
                      )}
                      {selectedCategory !== "すべて" && (
                        <strong className="ml-1">[{selectedCategory}]</strong>
                      )}
                      {search.trim() !== "" && (
                        <strong className="ml-1">「{search.trim()}」</strong>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStore("全体");
                        setSelectedCategory("すべて");
                        setSearch("");
                      }}
                      className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-brand-blue ring-1 ring-blue-200 hover:bg-blue-100"
                    >
                      絞り込みをすべて解除
                    </button>
                  </div>
                )}

                {errorMsg && (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                    {errorMsg}
                  </div>
                )}

                {loadingTasks ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
                      />
                    ))}
                  </div>
                ) : tasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
                    {viewMode === "active" ? (
                      <CheckCircle2 className="h-10 w-10 text-emerald-400" />
                    ) : (
                      <Inbox className="h-10 w-10 text-slate-300" />
                    )}
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      {viewMode === "active"
                        ? "該当する未対応タスクはありません"
                        : "処理済みのタスクはまだありません"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {viewMode === "active"
                        ? counts.未対応 > 0
                          ? `全体の未対応タスクは ${counts.未対応}件 ありますが、現在の絞り込み条件に一致していません。`
                          : "新しいタスクを追加するか、データ収集を実行してください。"
                        : "未対応タスクを「共有済」または「未共有」にするとここに表示されます。"}
                    </p>
                    {viewMode === "active" &&
                      (selectedStore !== "全体" ||
                        selectedCategory !== "すべて" ||
                        search.trim() !== "") && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStore("全体");
                            setSelectedCategory("すべて");
                            setSearch("");
                          }}
                          className="mt-3 rounded-full bg-brand-blue px-4 py-1.5 text-xs font-medium text-white hover:bg-brand-blue-hover"
                        >
                          絞り込みを解除して全{counts.未対応}件を表示
                        </button>
                      )}
                  </div>
                ) : (
                  <div className="space-y-3 pb-10">
                    {tasks.map((task) => (
                      <TaskCard
                        key={task.task_id}
                        task={task}
                        isCompletedView={viewMode === "completed"}
                        onChangeStatus={handleChangeStatus}
                        onAddReply={handleAddReply}
                        onCopySuccess={(msg) => showToast(msg)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      <AddTaskModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreate={handleCreateTask}
        defaultStore={selectedStore}
      />

      <BulkSkipModal
        open={bulkSkipModalOpen}
        onClose={() => setBulkSkipModalOpen(false)}
        tasks={tasks}
        filterLabel={[
          selectedStore === "全体" ? "全店舗" : selectedStore,
          selectedCategory === "すべて" ? "全カテゴリ" : selectedCategory,
          search.trim() ? `検索「${search.trim()}」` : "",
        ]
          .filter(Boolean)
          .join(" / ")}
        onBulkSkip={handleBulkSkip}
      />

      <GasConfigModal
        open={gasModalOpen}
        onClose={() => setGasModalOpen(false)}
        errorMessage={gasErrorMsg}
        onSaved={() => {
          setGasModalOpen(false);
          setGasErrorMsg("");
          loadMeta();
          loadTasks();
          loadJobsAndLogs();
        }}
      />

      {/* トースト通知 */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-slate-900 px-5 py-2.5 text-xs font-medium text-white shadow-lg">
          <span>{toast.message}</span>
          {toast.undoTaskId && (
            <button
              type="button"
              onClick={() => {
                const tid = toast.undoTaskId!;
                setToast(null);
                handleChangeStatus(tid, "未対応");
              }}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-white/25"
            >
              <RotateCcw className="h-3 w-3" />
              元に戻す
            </button>
          )}
        </div>
      )}
    </div>
  );
}
