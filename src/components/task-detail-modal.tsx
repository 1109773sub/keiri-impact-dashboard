"use client";

import { useEffect, useState } from "react";
import type { RequestItem, RequestStatus } from "@/types/dashboard";

type TaskDetailModalProps = {
  item: RequestItem;
  onClose: () => void;
  onSave?: () => void;
};

const AI_TOOL_KEYWORDS = ["chatgpt", "claude", "gpt", "copilot", "gemini", "bard", "perplexity"];
function isAiTool(tool: string): boolean {
  const lower = tool.toLowerCase();
  return AI_TOOL_KEYWORDS.some((kw) => lower.includes(kw)) || /\bai\b/.test(lower);
}

function statusClass(status: RequestStatus): string {
  switch (status) {
    case "完了":
      return "bg-emerald-100 text-emerald-700";
    case "対応中":
      return "bg-orange-100 text-orange-700";
    case "保留":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function formatHours(value: number | null | undefined): string {
  if (value == null) return "-";
  return `${value.toLocaleString("ja-JP", { maximumFractionDigits: 2 })}h`;
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <span className="w-24 shrink-0 text-xs text-slate-400">{label}</span>
      <span className="text-sm text-slate-700">{value || "-"}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-400">{title}</h3>
      <div className="text-sm leading-relaxed text-slate-700">{children}</div>
    </div>
  );
}

type FormData = {
  担当者: string;
  進捗状況: string;
  優先順位: string;
  開始日: string;
  完了日: string;
  見込み所要時間: string;
  方針: string;
  機能分類: string;
  リソース: string;
  メモ: string;
  after_hours: string;
  monthly_count: string;
};

function initForm(item: RequestItem): FormData {
  return {
    担当者: item.assignee ?? "",
    // 旧データは自由テキストの場合があるため select の有効値以外は空文字（= 未対応）にマッピング
    進捗状況: (["対応中", "完了", "保留"].includes(item.progressNote ?? "")) ? (item.progressNote ?? "") : "",
    優先順位: item.priority ?? "",
    開始日: item.startDate ?? "",
    完了日: item.completionDate ?? "",
    見込み所要時間: item.estimatedHours ?? "",
    方針: item.policy ?? "",
    機能分類: item.functionCategory ?? "",
    リソース: item.resources ?? "",
    メモ: item.memo ?? "",
    after_hours:
      item.rawAfterHours !== null && item.rawAfterHours !== undefined ? String(item.rawAfterHours) : "",
    monthly_count:
      item.rawMonthlyCount !== null && item.rawMonthlyCount !== undefined
        ? String(item.rawMonthlyCount)
        : item.monthlyCount > 0
          ? String(item.monthlyCount)
          : "",
  };
}

export function TaskDetailModal({ item, onClose, onSave }: TaskDetailModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<FormData>(() => initForm(item));
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // ESC キーで閉じる / 編集キャンセル
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (isEditing) {
          setIsEditing(false);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, isEditing]);

  function handleEditStart() {
    setForm(initForm(item));
    setSaveError(null);
    setIsEditing(true);
  }

  function handleField(field: keyof FormData, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSave() {
    setIsSaving(true);
    setSaveError(null);
    try {
      const parseNumeric = (v: string): number | null => {
        if (v === "" || v === null || v === undefined) return null;
        const n = parseFloat(v);
        return isNaN(n) ? null : n;
      };
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item.id,
          担当者: form.担当者 || null,
          進捗状況: form.進捗状況 || null,
          優先順位: form.優先順位 || null,
          開始日: form.開始日 || null,
          完了日: form.完了日 || null,
          見込み所要時間: form.見込み所要時間 || null,
          方針: form.方針 || null,
          機能分類: form.機能分類 || null,
          リソース: form.リソース || null,
          メモ: form.メモ || null,
          after_hours: parseNumeric(form.after_hours),
          monthly_count: parseNumeric(form.monthly_count),
        }),
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        setSaveError(data.error ?? "保存に失敗しました");
        return;
      }
      setIsEditing(false);
      onSave?.();
    } catch {
      setSaveError("通信エラーが発生しました");
    } finally {
      setIsSaving(false);
    }
  }

  const categories = item.functionCategory
    ? item.functionCategory
        .split(/[\n,／/]/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const inputClass =
    "w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none ring-blue-200 transition focus:ring-2";
  const labelClass = "flex flex-col gap-1 text-xs text-slate-600";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      onClick={isEditing ? undefined : onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-[860px] flex-col overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className="sticky top-0 z-10 border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono">#{item.id}</span>
                <span>{item.date}</span>
                <span className={`rounded-full px-2 py-0.5 font-semibold ${statusClass(item.status)}`}>
                  {item.status}
                </span>
                {item.priority && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-700">
                    優先度: {item.priority}
                  </span>
                )}
              </div>
              <h2 className="mt-1.5 text-base font-bold leading-snug text-slate-900">{item.summary}</h2>
              <p className="mt-1 text-xs text-slate-500">
                提案者: <span className="font-medium text-slate-700">{item.requester}</span>
                {item.assignee && (
                  <>
                    　改善実施者: <span className="font-medium text-slate-700">{item.assignee}</span>
                  </>
                )}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {!isEditing && (
                <button
                  type="button"
                  onClick={handleEditStart}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  編集
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="閉じる"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* 活用ツール */}
          {item.tools.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {item.tools.map((tool) =>
                isAiTool(tool) ? (
                  <span
                    key={tool}
                    className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700"
                  >
                    ✦ {tool}
                  </span>
                ) : (
                  <span key={tool} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                    {tool}
                  </span>
                ),
              )}
            </div>
          )}
        </div>

        {/* コンテンツ */}
        {isEditing ? (
          /* 編集フォーム */
          <div className="flex flex-col gap-5 px-6 py-6">
            {/* 基本情報 */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                改善実施者
                <input
                  type="text"
                  value={form.担当者}
                  onChange={(e) => handleField("担当者", e.target.value)}
                  className={inputClass}
                  placeholder="氏名"
                />
              </label>
              <label className={labelClass}>
                進捗状況
                <select
                  value={form.進捗状況}
                  onChange={(e) => handleField("進捗状況", e.target.value)}
                  className={inputClass}
                >
                  <option value="">未対応</option>
                  <option value="対応中">対応中</option>
                  <option value="完了">完了</option>
                  <option value="保留">保留</option>
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <label className={labelClass}>
                優先順位
                <select
                  value={form.優先順位}
                  onChange={(e) => handleField("優先順位", e.target.value)}
                  className={inputClass}
                >
                  <option value="">未設定</option>
                  <option value="高">高</option>
                  <option value="中">中</option>
                  <option value="低">低</option>
                </select>
              </label>
              <label className={labelClass}>
                開始日
                <input
                  type="date"
                  value={form.開始日}
                  onChange={(e) => handleField("開始日", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                完了日
                <input
                  type="date"
                  value={form.完了日}
                  onChange={(e) => handleField("完了日", e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className={labelClass}>
                見込み所要時間
                <input
                  type="text"
                  value={form.見込み所要時間}
                  onChange={(e) => handleField("見込み所要時間", e.target.value)}
                  className={inputClass}
                  placeholder="例: 2h"
                />
              </label>
            </div>

            <label className={labelClass}>
              機能分類
              <input
                type="text"
                value={form.機能分類}
                onChange={(e) => handleField("機能分類", e.target.value)}
                className={inputClass}
                placeholder="例: 会計処理, 仕訳入力"
              />
            </label>

            <label className={labelClass}>
              改善の方針
              <textarea
                value={form.方針}
                onChange={(e) => handleField("方針", e.target.value)}
                rows={3}
                className={inputClass}
                placeholder="改善アプローチや解決方法を記入してください"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>
                リソース
                <input
                  type="text"
                  value={form.リソース}
                  onChange={(e) => handleField("リソース", e.target.value)}
                  className={inputClass}
                  placeholder="参考URL・ドキュメント等"
                />
              </label>
              <label className={labelClass}>
                メモ
                <input
                  type="text"
                  value={form.メモ}
                  onChange={(e) => handleField("メモ", e.target.value)}
                  className={inputClass}
                  placeholder="補足メモ"
                />
              </label>
            </div>

            {/* 時間・実績 */}
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <h4 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
                時間・実績
              </h4>
              {/* 改善前時間は依頼票の所要時間から自動取得（読み取り専用） */}
              {item.beforeHoursPerRun !== null && (
                <p className="mb-3 text-xs text-slate-500">
                  改善前の時間 (依頼票より):{" "}
                  <span className="font-semibold text-slate-700">{item.beforeHoursPerRun}h/回</span>
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelClass}>
                  改善後の時間 (h/回)
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    value={form.after_hours}
                    onChange={(e) => handleField("after_hours", e.target.value)}
                    className={inputClass}
                    placeholder="例: 0.25"
                  />
                </label>
                <label className={labelClass}>
                  月間発生回数
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={form.monthly_count}
                    onChange={(e) => handleField("monthly_count", e.target.value)}
                    className={inputClass}
                    placeholder="例: 4"
                  />
                </label>
              </div>
              {item.beforeHoursPerRun !== null && form.after_hours && form.monthly_count && (
                <p className="mt-2 text-xs text-blue-600">
                  月間削減時間:{" "}
                  {(
                    (item.beforeHoursPerRun - parseFloat(form.after_hours)) *
                    parseFloat(form.monthly_count)
                  ).toFixed(2)}
                  h/月
                </p>
              )}
            </div>

            {saveError && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{saveError}</p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                disabled={isSaving}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
              >
                {isSaving ? "保存中..." : "保存"}
              </button>
            </div>
          </div>
        ) : (
          /* 詳細表示 */
          <div className="grid gap-6 px-6 py-6 sm:grid-cols-2">
            {/* 左カラム */}
            <div className="flex flex-col gap-6">
              {item.detail && (
                <Section title="依頼の背景・内容">
                  <p className="whitespace-pre-wrap">{item.detail}</p>
                  {item.remarks && (
                    <p className="mt-2 whitespace-pre-wrap text-slate-500">{item.remarks}</p>
                  )}
                </Section>
              )}

              {item.policy && (
                <Section title="改善の方針">
                  <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
                    <p className="whitespace-pre-wrap text-blue-900">{item.policy}</p>
                  </div>
                </Section>
              )}

              {(item.monthlyWorkHours !== null ||
                item.monthlySavedHours !== null ||
                item.estimatedHours !== null) && (
                <Section title="時間・実績">
                  {/* 改善前 → 改善後 → 削減 の並び */}
                  <div className="flex items-stretch gap-2">
                    {item.monthlyWorkHours !== null && (
                      <div className="flex-1 rounded-xl bg-slate-50 p-3 text-center">
                        <p className="text-xs text-slate-500">改善前/月</p>
                        <p className="mt-1 text-lg font-bold text-slate-800">
                          {formatHours(item.monthlyWorkHours)}
                        </p>
                      </div>
                    )}
                    {item.monthlyAfterHours != null && (
                      <>
                        <div className="flex items-center text-slate-300 text-lg">→</div>
                        <div className="flex-1 rounded-xl bg-slate-50 p-3 text-center">
                          <p className="text-xs text-slate-500">改善後/月</p>
                          <p className="mt-1 text-lg font-bold text-slate-600">
                            {formatHours(item.monthlyAfterHours)}
                          </p>
                        </div>
                        <div className="flex items-center text-blue-300 text-lg">▼</div>
                        <div className="flex-1 rounded-xl bg-blue-50 p-3 text-center">
                          <p className="text-xs text-blue-600">削減/月</p>
                          <p className="mt-1 text-lg font-bold text-blue-700">
                            {formatHours(item.monthlySavedHours)}
                          </p>
                        </div>
                      </>
                    )}
                    {item.monthlyAfterHours == null && item.monthlySavedHours == null && item.estimatedHours && (
                      <div className="flex-1 rounded-xl bg-slate-50 p-3 text-center">
                        <p className="text-xs text-slate-500">見込み実装</p>
                        <p className="mt-1 text-base font-bold text-slate-800">{item.estimatedHours}</p>
                      </div>
                    )}
                  </div>
                  {item.estimatedHours && item.monthlyAfterHours != null && (
                    <p className="mt-2 text-xs text-slate-400">見込み実装時間: {item.estimatedHours}</p>
                  )}
                  {item.monthlyCount > 1 && (
                    <p className="mt-2 text-xs text-slate-400">月間発生回数: {item.monthlyCount}回</p>
                  )}
                </Section>
              )}
            </div>

            {/* 右カラム */}
            <div className="flex flex-col gap-6">
              <Section title="進捗情報">
                <div className="flex flex-col gap-2">
                  <InfoRow label="担当者" value={item.assignee} />
                  <InfoRow label="優先度" value={item.priority} />
                  <InfoRow label="開始日" value={item.startDate} />
                  <InfoRow label="完了日" value={item.completionDate} />
                </div>
              </Section>

              {categories.length > 0 && (
                <Section title="機能分類">
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                      >
                        {cat}
                      </span>
                    ))}
                  </div>
                </Section>
              )}

              {item.resources && (
                <Section title="リソース">
                  <p className="whitespace-pre-wrap text-slate-600">{item.resources}</p>
                </Section>
              )}

              {item.progressNote && (
                <Section title="進捗ログ">
                  <p className="whitespace-pre-wrap text-slate-600">{item.progressNote}</p>
                </Section>
              )}

              {item.memo && (
                <Section title="メモ">
                  <p className="whitespace-pre-wrap text-slate-600">{item.memo}</p>
                </Section>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
