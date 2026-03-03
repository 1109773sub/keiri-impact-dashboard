"use client";

import { useState } from "react";
import type { RequestItem } from "@/types/dashboard";
import { TaskDetailModal } from "@/components/task-detail-modal";

type CompletedHighlightsProps = {
  items: RequestItem[];
};

const AI_TOOL_KEYWORDS = ["chatgpt", "claude", "gpt", "copilot", "gemini", "bard", "perplexity"];
function isAiTool(tool: string): boolean {
  const lower = tool.toLowerCase();
  return AI_TOOL_KEYWORDS.some((kw) => lower.includes(kw)) || /\bai\b/.test(lower);
}

export function CompletedHighlights({ items }: CompletedHighlightsProps) {
  const [selected, setSelected] = useState<RequestItem | null>(null);

  const completed = items
    .filter((item) => item.status === "完了")
    .sort((a, b) => b.id - a.id);

  if (completed.length === 0) return null;

  return (
    <>
      <section className="mt-6">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">完了事例ピックアップ</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              解決済みの改善事例です。方針やアプローチを参考にしてください。クリックで詳細を表示。
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            {completed.length}件 完了
          </span>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-1">
          {completed.map((item) => {
            const hasAi = item.tools.some(isAiTool);
            const categories = item.functionCategory
              ? item.functionCategory.split(/[\n,／/]/).map((s) => s.trim()).filter(Boolean)
              : [];

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item)}
                className="dashboard-entry group flex w-72 shrink-0 flex-col rounded-2xl border border-slate-200/80 bg-white/85 p-5 text-left shadow-sm backdrop-blur-sm transition hover:border-blue-300 hover:shadow-md"
              >
                {/* ヘッダー */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                    <span className="font-mono text-slate-400">#{item.id}</span>
                    <span>{item.date}</span>
                    {hasAi && (
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 font-semibold text-indigo-700">
                        ✦ AI活用
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    完了
                  </span>
                </div>

                {/* タイトル */}
                <p className="mt-3 text-sm font-bold leading-snug text-slate-900 group-hover:text-blue-800">
                  {item.summary}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">提案: {item.requester}</p>

                {/* 改善の方針（メイン訴求） */}
                {item.policy ? (
                  <div className="mt-3 flex-1 rounded-xl border border-blue-200/70 bg-blue-50/60 p-3">
                    <p className="mb-1 text-xs font-semibold text-blue-700">改善の方針</p>
                    <p className="line-clamp-3 text-xs leading-relaxed text-blue-900">{item.policy}</p>
                  </div>
                ) : (
                  <div className="mt-3 flex-1 rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-400">方針未記入</p>
                  </div>
                )}

                {/* フッター */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {item.tools.map((tool) =>
                      isAiTool(tool) ? (
                        <span
                          key={tool}
                          className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700"
                        >
                          ✦ {tool}
                        </span>
                      ) : (
                        <span key={tool} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                          {tool}
                        </span>
                      ),
                    )}
                  </div>
                  {categories.length > 0 && (
                    <span className="text-xs text-slate-400">{categories[0]}{categories.length > 1 ? ` +${categories.length - 1}` : ""}</span>
                  )}
                </div>

                {item.assignee && (
                  <p className="mt-2 text-xs text-slate-500">
                    実施者: <span className="font-medium text-slate-700">{item.assignee}</span>
                    {item.monthlyWorkHours !== null && (
                      <span className="ml-2 text-blue-600">
                        工数 {item.monthlyWorkHours.toLocaleString("ja-JP", { maximumFractionDigits: 2 })}h/月
                      </span>
                    )}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {selected && <TaskDetailModal item={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
