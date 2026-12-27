import type {
  CategoryType,
  HealthResponse,
  JobDefinition,
  JobLog,
  StaffReply,
  StaffReplyCreateInput,
  StoreType,
  SyncResult,
  SyncStatus,
  Task,
  TaskCreateInput,
  TaskStatusType,
} from "./types";

const BASE_URL = "/api";
const LS_GAS_URL_KEY = "au_ops_gas_url";
const LS_GAS_PASS_KEY = "au_ops_gas_passcode";

const ENV_GAS_URL = (import.meta.env.VITE_GAS_URL as string | undefined) || "";
export const IS_GAS_MODE: boolean =
  import.meta.env.VITE_API_MODE === "gas" ||
  Boolean(ENV_GAS_URL.trim()) ||
  (typeof window !== "undefined" &&
    window.location.hostname.endsWith("github.io"));

export class GasAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GasAuthError";
  }
}

export function getGasConfig(): { url: string; passcode: string } {
  if (typeof window === "undefined") {
    return { url: ENV_GAS_URL.trim(), passcode: "" };
  }
  const savedUrl = window.localStorage.getItem(LS_GAS_URL_KEY) || "";
  const savedPass = window.localStorage.getItem(LS_GAS_PASS_KEY) || "";
  return {
    url: (savedUrl || ENV_GAS_URL).trim(),
    passcode: savedPass,
  };
}

export function saveGasConfig(url: string, passcode: string): void {
  window.localStorage.setItem(LS_GAS_URL_KEY, url.trim());
  window.localStorage.setItem(LS_GAS_PASS_KEY, passcode);
}

const STATIC_JOBS: JobDefinition[] = [
  {
    job_id: "job1",
    order: 1,
    name: "実績監査＆通知表生成",
    description: "当月実績の入力監査・個人別A4通知表PNG・全体12パネルPNG・総合Docを生成しDriveへ格納",
    phase: 3,
    implemented: true,
    category: "通知表",
  },
  {
    job_id: "job2",
    order: 2,
    name: "共有ボード未確認チェック",
    description: "共有ボードから未チェック・未提出者（高田・小倍除外）を抽出し周知文を登録",
    phase: 2,
    implemented: true,
    category: "共有ボード",
  },
  {
    job_id: "job3",
    order: 3,
    name: "auPOS取得＆Excel/シート同期",
    description: "auPOS売上明細CSV出力 → 当月.xlsx貼付・リンク更新 → スプレッドシート同期.bat実行",
    phase: 2,
    implemented: true,
    category: "その他",
  },
  {
    job_id: "job4",
    order: 4,
    name: "サンキューコール予約率集計",
    description: "反映済み判定のうえ全14名別の予約率を算出し、当日出勤の対象者メンション付き共有文を作成",
    phase: 3,
    implemented: true,
    category: "サンキューコール",
  },
  {
    job_id: "job5",
    order: 5,
    name: "Google口コミ集計＆共有文作成",
    description: "口コミコムから北名古屋・茶屋の総合評価・直近7日間口コミ・当月★4以上件数を取得し共有文を作成",
    phase: 2,
    implemented: true,
    category: "Google口コミ",
  },
  {
    job_id: "job6",
    order: 6,
    name: "個別LINE文章の作成",
    description: "実績と過去の返信履歴を踏まえ、確認したい質問を3つ盛り込んだ個別LINE文面を作成",
    phase: 3,
    implemented: true,
    category: "個別LINE",
  },
  {
    job_id: "job7",
    order: 7,
    name: "現状フィードバック作成",
    description: "北名古屋・茶屋の店舗別および各スタッフの現状フィードバックを作成しタスクへ登録",
    phase: 3,
    implemented: true,
    category: "現状フィードバック",
  },
];

async function localRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const data = (await res.json()) as { detail?: string };
      if (data.detail) detail = data.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

async function gasRequest<T>(
  action: string,
  payload: Record<string, unknown> = {}
): Promise<T> {
  const { url, passcode } = getGasConfig();
  if (!url) {
    throw new GasAuthError("GAS ウェブアプリURLが未設定です");
  }
  // text/plain を指定して CORS プリフライト（OPTIONS）を回避する
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ action, passcode, payload }),
  });
  if (!res.ok) {
    throw new Error(`GAS通信エラー: HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    ok: boolean;
    data?: T;
    code?: string;
    error?: string;
  };
  if (!data.ok) {
    if (data.code === "UNAUTHORIZED") {
      throw new GasAuthError(data.error || "パスコードが正しくありません");
    }
    throw new Error(data.error || "GAS側でエラーが発生しました");
  }
  return data.data as T;
}

export const api = {
  health: () =>
    IS_GAS_MODE
      ? gasRequest<HealthResponse>("health")
      : localRequest<HealthResponse>("/health"),

  listTasks: (params: {
    store?: StoreType;
    category?: CategoryType | "すべて";
    status?: TaskStatusType;
    include_completed?: boolean;
    search?: string;
  }) => {
    if (IS_GAS_MODE) {
      return gasRequest<Task[]>("listTasks", {
        store: params.store && params.store !== "全体" ? params.store : "",
        category:
          params.category && params.category !== "すべて" ? params.category : "",
        status: params.status || "",
        include_completed: Boolean(params.include_completed),
        search: params.search || "",
      });
    }
    const qs = new URLSearchParams();
    if (params.store && params.store !== "全体") qs.set("store", params.store);
    if (params.category && params.category !== "すべて")
      qs.set("category", params.category);
    if (params.status) qs.set("status", params.status);
    if (params.include_completed) qs.set("include_completed", "true");
    if (params.search && params.search.trim())
      qs.set("search", params.search.trim());
    const query = qs.toString();
    return localRequest<Task[]>(`/tasks${query ? `?${query}` : ""}`);
  },

  createTask: (input: TaskCreateInput) =>
    IS_GAS_MODE
      ? gasRequest<Task>("createTask", { ...input })
      : localRequest<Task>("/tasks", {
          method: "POST",
          body: JSON.stringify(input),
        }),

  changeStatus: (
    taskId: string,
    status: TaskStatusType,
    skipReason: string = ""
  ) =>
    IS_GAS_MODE
      ? gasRequest<Task>("changeStatus", {
          task_id: taskId,
          status,
          skip_reason: skipReason,
        })
      : localRequest<Task>(`/tasks/${encodeURIComponent(taskId)}/status`, {
          method: "POST",
          body: JSON.stringify({ status, skip_reason: skipReason }),
        }),

  bulkChangeStatus: async (
    taskIds: string[],
    status: TaskStatusType,
    skipReason: string = ""
  ): Promise<{ updated_count: number; task_ids: string[] }> => {
    if (taskIds.length === 0) {
      return { updated_count: 0, task_ids: [] };
    }
    if (IS_GAS_MODE) {
      try {
        return await gasRequest<{ updated_count: number; task_ids: string[] }>(
          "bulkChangeStatus",
          {
            task_ids: taskIds,
            status,
            skip_reason: skipReason,
          }
        );
      } catch (err) {
        // 旧GASバージョンで bulkChangeStatus 未対応時は既存の changeStatus へ自動フォールバック
        const msg = err instanceof Error ? err.message : "";
        if (!msg.includes("不明なアクション")) {
          throw err;
        }
        const updated: string[] = [];
        for (const tid of taskIds) {
          await gasRequest<Task>("changeStatus", {
            task_id: tid,
            status,
            skip_reason: skipReason,
          });
          updated.push(tid);
        }
        return { updated_count: updated.length, task_ids: updated };
      }
    }
    return localRequest<{ updated_count: number; task_ids: string[] }>(
      "/tasks/bulk-status",
      {
        method: "POST",
        body: JSON.stringify({
          task_ids: taskIds,
          status,
          skip_reason: skipReason,
        }),
      }
    );
  },

  deleteTask: (taskId: string) =>
    localRequest<{ deleted: boolean }>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: "DELETE",
    }),

  createReply: (taskId: string, input: StaffReplyCreateInput) =>
    IS_GAS_MODE
      ? gasRequest<StaffReply>("createReply", { task_id: taskId, ...input })
      : localRequest<StaffReply>(`/tasks/${encodeURIComponent(taskId)}/replies`, {
          method: "POST",
          body: JSON.stringify(input),
        }),

  listJobs: () =>
    IS_GAS_MODE
      ? Promise.resolve(STATIC_JOBS)
      : localRequest<JobDefinition[]>("/jobs"),

  listJobLogs: (limit = 40) =>
    IS_GAS_MODE
      ? gasRequest<JobLog[]>("listLogs", { limit })
      : localRequest<JobLog[]>(`/jobs/logs?limit=${limit}`),

  runJob: (jobId: string) => {
    if (IS_GAS_MODE) {
      return Promise.reject(
        new Error("処理1〜7は社用PC（run_jobs_only.bat またはローカル画面）から実行してください。")
      );
    }
    return localRequest<{
      logs: JobLog[];
      tasks_created: number;
      sync_warning: string;
    }>(`/jobs/${encodeURIComponent(jobId)}/run`, { method: "POST" });
  },

  runJob3WithCsv: (csvPath: string) => {
    if (IS_GAS_MODE) {
      return Promise.reject(
        new Error("ローカルCSV取込は社用PCのローカル画面から実行してください。")
      );
    }
    return localRequest<{
      logs: JobLog[];
      tasks_created: number;
      sync_warning: string;
    }>("/jobs/job3/run-csv", {
      method: "POST",
      body: JSON.stringify({ csv_path: csvPath }),
    });
  },

  openLoginBrowser: (target: "aupos" | "kutikomi" | "shared_board") => {
    if (IS_GAS_MODE) {
      return Promise.reject(
        new Error("専用Chrome起動は社用PCのローカル画面からのみ利用できます。")
      );
    }
    return localRequest<{ message: string }>(
      `/browser/open/${encodeURIComponent(target)}`,
      { method: "POST" }
    );
  },

  syncStatus: async (): Promise<SyncStatus> => {
    if (IS_GAS_MODE) {
      const h = await gasRequest<HealthResponse>("health");
      return h.sheets;
    }
    return localRequest<SyncStatus>("/sync/status");
  },

  triggerSync: async (): Promise<SyncResult> => {
    if (IS_GAS_MODE) {
      const h = await gasRequest<HealthResponse>("health");
      return {
        ok: true,
        mode: "sheets",
        message: "最新データをスプレッドシートから再読込しました",
        pushed_tasks: 0,
        pulled_tasks: h.counts.合計,
        pushed_replies: 0,
        pulled_replies: h.counts.返信履歴,
        pushed_logs: 0,
        synced_at: h.sheets.last_synced_at,
      };
    }
    return localRequest<SyncResult>("/sync", { method: "POST" });
  },
};
