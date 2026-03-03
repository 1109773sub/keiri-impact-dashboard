"use client";

import { useEffect } from "react";
import type { RequestItem, RequestStatus } from "@/types/dashboard";

type TaskDetailModalProps = {
  item: RequestItem;
  onClose: () => void;
};

const AI_TOOL_KEYWORDS = ["chatgpt", "claude", "gpt", "copilot", "gemini", "bard", "perplexity"];
function isAiTool(tool: string): boolean {
  const lower = tool.toLowerCase();
  return AI_TOOL_KEYWORDS.some((kw) => lower.includes(kw)) || /\bai\b/.test(lower);
}

function statusClass(status: RequestStatus): string {
  switch (status) {
    case "完了":
      return "bg-zinc-900 text-white";
    case "対応中":
      return "bg-zinc-200 text-zinc-700";
    case "保留":
      return "bg-zinc-100 text-zinc-500";
    default:
      return "bg-zinc-100 text-zinc-400";
  }
}

function formatHours(value: number | null): string {
  if (value === null) return "-";
  return `${value.toLocaleString("ja-JP", { maximumFractionDigits: 2 })}h`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-zinc-400">{title}</h3>
      <div className="text-sm leading-relaxed text-zinc-700">{children}</div>
    </div>
  );
}

export function TaskDetailModal({ item, onClose }: TaskDetailModalProps) {
  // ESCキーで閉じる
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const categories = item.functionCategory
    ? item.functionCategory.split(/[\n,／/]/).map((s) => s.trim()).filter(Boolean)
    : [];

  const hasNumbers =
    item.monthlyWorkHours !== null ||
    item.monthlySavedHours !== null ||
    item.estimatedHours !== null;

  return (
    // 背景オーバーレイ
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* モーダル本体 — クリックが背面に伝わらないよう stopPropagation */}
      <div
        className="relative flex max-h-[88vh] w-full max-w-[640px] flex-col overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className="sticky top-0 z-10 border-b border-zinc-100 bg-white/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="font-mono">#{item.id}</span>
                <span>{item.date}</span>
                <span className={`rounded-full px-2 py-0.5 font-semibold ${statusClass(item.status)}`}>
                  {item.status}
                </span>
                {item.priority && (
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-semibold text-zinc-600">
                    優先度: {item.priority}
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-base font-bold leading-snug text-zinc-900">{item.summary}</h2>
              <p className="mt-1 text-xs text-zinc-400">
                提案者: <span className="font-medium text-zinc-700">{item.requester}</span>
                {item.assignee && (
                  <>
                    　改善実施者: <span className="font-medium text-zinc-700">{item.assignee}</span>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
              aria-label="閉じる"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* 活用ツール */}
          {item.tools.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {item.tools.map((tool) =>
                isAiTool(tool) ? (
                  <span
                    key={tool}
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-semibold text-white"
                  >
                    ✦ {tool}
                  </span>
                ) : (
                  <span key={tool} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-600">
                    {tool}
                  </span>
                ),
              )}
            </div>
          )}
        </div>

        {/* コンテンツ */}
        <div className="flex flex-col gap-6 px-6 py-6">
          {/* 依頼の背景・内容 */}
          {item.detail && (
            <Section title="依頼の背景・内容">
              <p className="whitespace-pre-wrap">{item.detail}</p>
              {item.remarks && (
                <p className="mt-2 whitespace-pre-wrap text-zinc-400">{item.remarks}</p>
              )}
            </Section>
          )}

          {/* 改善の方針 — 最重要：ナレッジ共有の核 */}
          {item.policy && (
            <Section title="改善の方針">
              <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
                <p className="whitespace-pre-wrap text-zinc-800">{item.policy}</p>
              </div>
            </Section>
          )}

          {/* 機能分類 */}
          {categories.length > 0 && (
            <Section title="機能分類">
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <span key={cat} className="rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-600">
                    {cat}
                  </span>
                ))}
              </div>
            </Section>
          )}

          {/* 工数・実績数値 */}
          {hasNumbers && (
            <Section title="工数・実績">
              <div className="grid grid-cols-3 gap-3">
                {item.monthlyWorkHours !== null && (
                  <div className="rounded-xl bg-zinc-50 p-3 text-center">
                    <p className="text-xs text-zinc-400">改善前工数/月</p>
                    <p className="mt-1 text-lg font-bold text-zinc-900">{formatHours(item.monthlyWorkHours)}</p>
                  </div>
                )}
                {item.estimatedHours && (
                  <div className="rounded-xl bg-zinc-50 p-3 text-center">
                    <p className="text-xs text-zinc-400">見込み実装工数</p>
                    <p className="mt-1 text-lg font-bold text-zinc-900">{item.estimatedHours}</p>
                  </div>
                )}
                {item.monthlySavedHours !== null && (
                  <div className="rounded-xl bg-zinc-900 p-3 text-center">
                    <p className="text-xs text-zinc-400">削減時間/月</p>
                    <p className="mt-1 text-lg font-bold text-white">{formatHours(item.monthlySavedHours)}</p>
                  </div>
                )}
              </div>
              {item.monthlyCount > 1 && (
                <p className="mt-2 text-xs text-zinc-400">月間発生回数: {item.monthlyCount}回</p>
              )}
            </Section>
          )}

          {/* 進捗ログ */}
          {item.progressNote && (
            <Section title="進捗ログ">
              <p className="whitespace-pre-wrap text-zinc-600">{item.progressNote}</p>
            </Section>
          )}

          {/* メモ */}
          {item.memo && (
            <Section title="メモ">
              <p className="whitespace-pre-wrap text-zinc-600">{item.memo}</p>
            </Section>
          )}
        </div>
      </div>
    </div>
  );
}
