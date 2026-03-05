"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { RequestItem, RequestStatus } from "@/types/dashboard";
import { TaskDetailModal } from "@/components/task-detail-modal";

type RecentRequestsTableProps = {
  items: RequestItem[];
};

type SortDirection = "asc" | "desc";
type StatusFilter = "all" | RequestStatus;
type SortKey =
  | "id"
  | "date"
  | "requester"
  | "summary"
  | "status"
  | "monthlyCount"
  | "monthlyWorkHours"
  | "taskWeightScore"
  | "monthlySavedHours"
  | "assignee";

const PAGE_SIZE = 20;
const collator = new Intl.Collator("ja");
const statusOrder: Record<RequestStatus, number> = {
  完了: 0,
  対応中: 1,
  未対応: 2,
  保留: 3,
  不明: 4,
};
const defaultSortDirection: Record<SortKey, SortDirection> = {
  id: "desc",
  date: "desc",
  requester: "asc",
  summary: "asc",
  status: "asc",
  monthlyCount: "desc",
  monthlyWorkHours: "desc",
  taskWeightScore: "desc",
  monthlySavedHours: "desc",
  assignee: "asc",
};

const AI_TOOL_KEYWORDS = ["chatgpt", "claude", "gpt", "copilot", "gemini", "bard", "perplexity"];
function isAiTool(tool: string): boolean {
  const lower = tool.toLowerCase();
  return AI_TOOL_KEYWORDS.some((kw) => lower.includes(kw)) || /\bai\b/.test(lower);
}

function formatHours(value: number | null): string {
  if (value === null) return "-";
  return `${value.toLocaleString("ja-JP", { maximumFractionDigits: 2 })}h`;
}

function formatCount(value: number): string {
  return value.toLocaleString("ja-JP", { maximumFractionDigits: 2 });
}

// 重みは整数表示
function formatWeight(value: number | null): string {
  if (value === null) return "-";
  return value.toLocaleString("ja-JP", { maximumFractionDigits: 0 });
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

function compareNullableNumber(a: number | null, b: number | null, direction: SortDirection): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return direction === "asc" ? a - b : b - a;
}

function compareNullableText(a: string | null, b: string | null, direction: SortDirection): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  const compared = collator.compare(a, b);
  return direction === "asc" ? compared : -compared;
}

function sortIndicator(active: boolean, direction: SortDirection): string {
  if (!active) return "↕";
  return direction === "asc" ? "↑" : "↓";
}

export function RecentRequestsTable({ items }: RecentRequestsTableProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("taskWeightScore");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState<RequestItem | null>(null);

  const assigneeOptions = useMemo(
    () =>
      [...new Set(items.map((item) => item.assignee ?? "未割当"))]
        .filter((a) => a !== "未割当")
        .sort((a, b) => collator.compare(a, b)),
    [items],
  );

  const filteredAndSortedItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = items.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;

      const itemAssignee = item.assignee ?? "未割当";
      if (assigneeFilter !== "all" && itemAssignee !== assigneeFilter) return false;

      if (!normalizedQuery) return true;

      const searchable = [
        item.id,
        item.date,
        item.requester,
        item.summary,
        item.detail,
        item.tools.join(" "),
        item.assignee ?? "",
        item.policy ?? "",
        item.functionCategory ?? "",
      ]
        .join(" ")
        .toLowerCase();

      return searchable.includes(normalizedQuery);
    });

    return [...filtered].sort((left, right) => {
      switch (sortKey) {
        case "id":
          return sortDirection === "asc" ? left.id - right.id : right.id - left.id;
        case "date": {
          const compared = collator.compare(left.date, right.date);
          return sortDirection === "asc" ? compared : -compared;
        }
        case "requester":
          return compareNullableText(left.requester, right.requester, sortDirection);
        case "summary":
          return compareNullableText(left.summary, right.summary, sortDirection);
        case "status": {
          const compared = statusOrder[left.status] - statusOrder[right.status];
          return sortDirection === "asc" ? compared : -compared;
        }
        case "monthlyCount":
          return sortDirection === "asc"
            ? left.monthlyCount - right.monthlyCount
            : right.monthlyCount - left.monthlyCount;
        case "monthlyWorkHours":
          return compareNullableNumber(left.monthlyWorkHours, right.monthlyWorkHours, sortDirection);
        case "taskWeightScore":
          return compareNullableNumber(left.taskWeightScore, right.taskWeightScore, sortDirection);
        case "monthlySavedHours":
          return compareNullableNumber(left.monthlySavedHours, right.monthlySavedHours, sortDirection);
        case "assignee":
          return compareNullableText(left.assignee, right.assignee, sortDirection);
        default:
          return 0;
      }
    });
  }, [items, assigneeFilter, query, sortDirection, sortKey, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedItems.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filteredAndSortedItems.slice(pageStart, pageStart + PAGE_SIZE);

  function handleSort(nextKey: SortKey): void {
    setPage(1);
    if (sortKey === nextKey) {
      setSortDirection((previous) => (previous === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(nextKey);
    setSortDirection(defaultSortDirection[nextKey]);
  }

  return (
    <>
      <section className="dashboard-entry rounded-2xl border border-slate-200/80 bg-white/85 p-5 shadow-sm backdrop-blur-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">業務改善事例 一覧</h2>
            <p className="text-xs text-slate-500">
              行をクリックすると改善方針や詳細を確認できます。他メンバーのアプローチを参考にしてください。
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSort("assignee")}
            className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            改善実施者でソート {sortKey === "assignee" ? sortIndicator(true, sortDirection) : "↕"}
          </button>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <label className="space-y-1 text-xs text-slate-600">
            キーワード検索
            <input
              value={query}
              onChange={(event) => {
                setPage(1);
                setQuery(event.target.value);
              }}
              placeholder="概要 / 提案者 / ツール / 方針"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none ring-blue-200 transition focus:ring-2"
            />
          </label>
          <label className="space-y-1 text-xs text-slate-600">
            進捗状況
            <select
              value={statusFilter}
              onChange={(event) => {
                setPage(1);
                setStatusFilter(event.target.value as StatusFilter);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none ring-blue-200 transition focus:ring-2"
            >
              <option value="all">すべて</option>
              <option value="未対応">未対応</option>
              <option value="対応中">対応中</option>
              <option value="完了">完了</option>
              <option value="保留">保留</option>
            </select>
          </label>
          <label className="space-y-1 text-xs text-slate-600">
            改善実施者
            <select
              value={assigneeFilter}
              onChange={(event) => {
                setPage(1);
                setAssigneeFilter(event.target.value);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none ring-blue-200 transition focus:ring-2"
            >
              <option value="all">すべて</option>
              {assigneeOptions.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            全{items.length.toLocaleString("ja-JP")}件中 {filteredAndSortedItems.length.toLocaleString("ja-JP")}件を表示
          </p>
          <p>
            {filteredAndSortedItems.length === 0
              ? "0件"
              : `${(pageStart + 1).toLocaleString("ja-JP")} - ${Math.min(pageStart + PAGE_SIZE, filteredAndSortedItems.length).toLocaleString("ja-JP")}件`}
          </p>
        </div>

        <div className="mt-3 overflow-x-auto">
          <table className="min-w-[1380px] divide-y divide-slate-200 text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2">
                  <button type="button" onClick={() => handleSort("id")} className="font-semibold">
                    ID {sortIndicator(sortKey === "id", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2">
                  <button type="button" onClick={() => handleSort("date")} className="font-semibold">
                    日付 {sortIndicator(sortKey === "date", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2">
                  <button type="button" onClick={() => handleSort("requester")} className="font-semibold">
                    提案者 {sortIndicator(sortKey === "requester", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2">
                  <button type="button" onClick={() => handleSort("summary")} className="font-semibold">
                    改善内容 {sortIndicator(sortKey === "summary", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2">活用ツール</th>
                <th className="px-3 py-2">
                  <button type="button" onClick={() => handleSort("status")} className="font-semibold">
                    進捗 {sortIndicator(sortKey === "status", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2 text-right">
                  <button type="button" onClick={() => handleSort("monthlyCount")} className="font-semibold">
                    月間回数 {sortIndicator(sortKey === "monthlyCount", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2 text-right">
                  <button type="button" onClick={() => handleSort("monthlyWorkHours")} className="font-semibold">
                    改善前の時間/月 {sortIndicator(sortKey === "monthlyWorkHours", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2 text-right">
                  <button type="button" onClick={() => handleSort("taskWeightScore")} className="font-semibold">
                    重み {sortIndicator(sortKey === "taskWeightScore", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2 text-right">
                  <button type="button" onClick={() => handleSort("monthlySavedHours")} className="font-semibold">
                    削減時間/月 {sortIndicator(sortKey === "monthlySavedHours", sortDirection)}
                  </button>
                </th>
                <th className="px-3 py-2">
                  <button type="button" onClick={() => handleSort("assignee")} className="font-semibold">
                    改善実施者 {sortIndicator(sortKey === "assignee", sortDirection)}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-3 py-8 text-center text-sm text-slate-500">
                    条件に一致する事例がありません。
                  </td>
                </tr>
              ) : (
                pageItems.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className="cursor-pointer hover:bg-blue-50/40"
                  >
                    <td className="px-3 py-2 font-medium text-slate-900">{item.id}</td>
                    <td className="px-3 py-2">{item.date}</td>
                    <td className="px-3 py-2">{item.requester}</td>
                    <td className="max-w-[300px] px-3 py-2">
                      <p className="truncate" title={item.summary}>{item.summary}</p>
                      {item.policy && (
                        <p className="mt-0.5 truncate text-xs text-blue-600" title={item.policy}>
                          → {item.policy}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1">
                        {item.tools.length === 0 ? (
                          <span className="text-xs text-slate-400">-</span>
                        ) : (
                          item.tools.map((tool) =>
                            isAiTool(tool) ? (
                              <span
                                key={tool}
                                className="inline-flex items-center gap-0.5 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-700"
                              >
                                ✦ {tool}
                              </span>
                            ) : (
                              <span key={tool} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                                {tool}
                              </span>
                            ),
                          )
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusClass(item.status)}`}>
                          {item.status}
                        </span>
                        <span className="text-xs text-slate-500">{item.progressRate ?? 0}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right">{formatCount(item.monthlyCount)}</td>
                    <td className="px-3 py-2 text-right font-semibold text-slate-800">
                      {formatHours(item.monthlyWorkHours)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span className="inline-flex min-w-[44px] justify-end rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                        {formatWeight(item.taskWeightScore)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-blue-700">
                      {formatHours(item.monthlySavedHours)}
                    </td>
                    <td className="px-3 py-2">{item.assignee ?? "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 text-sm">
          <button
            type="button"
            onClick={() => setPage((previous) => Math.max(previous - 1, 1))}
            disabled={currentPage <= 1}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            前へ
          </button>
          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs text-slate-600">
            {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((previous) => Math.min(previous + 1, totalPages))}
            disabled={currentPage >= totalPages}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            次へ
          </button>
        </div>
      </section>

      {selectedItem && (
        <TaskDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onSave={() => {
            setSelectedItem(null);
            router.refresh();
          }}
        />
      )}
    </>
  );
}
