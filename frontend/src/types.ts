export type StoreType = "北名古屋" | "茶屋" | "全体";

export type CategoryType =
  | "通知表"
  | "共有ボード"
  | "サンキューコール"
  | "Google口コミ"
  | "個別LINE"
  | "現状フィードバック"
  | "その他";

export type TaskStatusType = "未対応" | "共有済" | "未共有";

export type JobStatusType = "成功" | "警告" | "エラー" | "実行中" | "未実装";

export type ViewMode = "active" | "completed" | "jobs";

export interface StaffReply {
  reply_id: string;
  task_id: string;
  store: StoreType;
  staff_name: string;
  reply_date: string;
  question_context: string;
  reply_text: string;
  tags: string;
  used_in_task_id: string;
  created_at: string;
  updated_at: string;
}

export interface Task {
  task_id: string;
  target_date: string;
  store: StoreType;
  category: CategoryType;
  title: string;
  target_staff: string;
  line_message: string;
  drive_url: string;
  status: TaskStatusType;
  skip_reason: string;
  completed_at: string;
  source_job: string;
  meta_json: string;
  created_at: string;
  updated_at: string;
  replies: StaffReply[];
}

export interface TaskCreateInput {
  target_date?: string;
  store: StoreType;
  category: CategoryType;
  title: string;
  target_staff: string;
  line_message: string;
  drive_url: string;
  source_job?: string;
}

export interface StaffReplyCreateInput {
  store: StoreType;
  staff_name: string;
  reply_date?: string;
  question_context?: string;
  reply_text: string;
  tags?: string;
}

export interface JobDefinition {
  job_id: string;
  order: number;
  name: string;
  description: string;
  phase: number;
  implemented: boolean;
  category: CategoryType;
}

export interface JobLog {
  log_id: string;
  job_id: string;
  job_name: string;
  status: JobStatusType;
  started_at: string;
  finished_at: string;
  tasks_created: number;
  summary: string;
  error_detail: string;
}

export interface SyncStatus {
  configured: boolean;
  mode: "sheets" | "local_only";
  spreadsheet_id: string;
  credentials_found: boolean;
  last_synced_at: string;
  last_sync_message: string;
}

export interface SyncResult {
  ok: boolean;
  mode: "sheets" | "local_only";
  message: string;
  pushed_tasks: number;
  pulled_tasks: number;
  pushed_replies: number;
  pulled_replies: number;
  pushed_logs: number;
  synced_at: string;
}

export interface HealthResponse {
  status: string;
  version: string;
  db_path: string;
  sheets: SyncStatus;
  counts: {
    未対応: number;
    共有済: number;
    未共有: number;
    合計: number;
    返信履歴: number;
  };
}

export const CATEGORIES: CategoryType[] = [
  "通知表",
  "共有ボード",
  "サンキューコール",
  "Google口コミ",
  "個別LINE",
  "現状フィードバック",
  "その他",
];

export const STORES: Array<{ value: StoreType; label: string }> = [
  { value: "全体", label: "すべて" },
  { value: "北名古屋", label: "北名古屋" },
  { value: "茶屋", label: "茶屋" },
];
