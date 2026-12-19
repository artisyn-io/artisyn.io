"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, RefreshCw, ShieldCheck, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/context/ToastProvider";
import { cn } from "@/lib/utils";
import type {
  CuratorVerificationRecord,
  CuratorVerificationState,
} from "@/lib/curator/verification-store";

type Filter = "pending" | "all";

const STATUS_STYLES: Record<CuratorVerificationState, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
};

function formatDate(iso?: string) {
  return iso
    ? new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" })
    : "—";
}

async function fetchVerificationRequests(): Promise<
  CuratorVerificationRecord[]
> {
  const res = await fetch("/api/admin/curator-verifications", {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  const data: { items: CuratorVerificationRecord[] } = await res.json();
  return data.items;
}

export default function CuratorVerificationsPage() {
  const toast = useToast();
  const [items, setItems] = useState<CuratorVerificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetchVerificationRequests()
      .then((data) => {
        setItems(data);
        setError(null);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error ? err.message : "Failed to load requests",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const refresh = () => {
    setLoading(true);
    setError(null);
    load();
  };

  const review = async (id: string, action: "approve" | "reject") => {
    setBusyId(id);
    try {
      const res = await fetch("/api/admin/curator-verifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, notes: notes[id] }),
      });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const { item }: { item: CuratorVerificationRecord } = await res.json();
      setItems((prev) => prev.map((i) => (i.id === id ? item : i)));
      setNotes((prev) => ({ ...prev, [id]: "" }));
      toast.success(
        action === "approve" ? "Curator approved." : "Curator rejected.",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const visible =
    filter === "pending" ? items.filter((i) => i.status === "pending") : items;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Curator verifications
          </h1>
          <p className="text-sm text-gray-500">
            Review pending verification applications and approve or reject
            curators.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["pending", "all"] as const).map((f) => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? "default" : "outline"}
              onClick={() => setFilter(f)}
            >
              {f === "pending" ? "Pending" : "All"}
            </Button>
          ))}
          <Button
            size="sm"
            variant="outline"
            onClick={refresh}
            aria-label="Refresh"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>
      </div>

      {error ? (
        <EmptyState
          title="Couldn't load verification requests"
          description={error}
          action={<Button onClick={refresh}>Try again</Button>}
        />
      ) : loading ? (
        <p className="py-12 text-center text-sm text-gray-500">
          Loading requests…
        </p>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck />}
          title={
            filter === "pending"
              ? "No pending verification requests"
              : "No verification requests"
          }
          description="New curator applications will appear here for review."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Specialization</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Notes / actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visible.map((item) => (
                <tr key={item.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">
                      {item.fullName ?? "Unnamed curator"}
                    </p>
                    <p className="text-xs text-gray-500">{item.id}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {item.specialization ?? "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {formatDate(item.submittedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium capitalize",
                        STATUS_STYLES[item.status],
                      )}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {item.status === "pending" ? (
                      <div className="flex min-w-[240px] flex-col gap-2">
                        <Textarea
                          aria-label={`Review notes for ${item.id}`}
                          placeholder="Notes (shown to the curator if rejected)"
                          rows={2}
                          value={notes[item.id] ?? ""}
                          onChange={(e) =>
                            setNotes((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            disabled={busyId === item.id}
                            onClick={() => void review(item.id, "approve")}
                          >
                            <Check className="mr-1 h-4 w-4" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busyId === item.id}
                            onClick={() => void review(item.id, "reject")}
                          >
                            <X className="mr-1 h-4 w-4" /> Reject
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-gray-600">
                        <p>Reviewed {formatDate(item.reviewedAt)}</p>
                        {(item.reviewNotes ??
                          item.rejectionReasons?.join(" ")) && (
                          <p className="mt-1 text-gray-500">
                            {item.reviewNotes ??
                              item.rejectionReasons?.join(" ")}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
