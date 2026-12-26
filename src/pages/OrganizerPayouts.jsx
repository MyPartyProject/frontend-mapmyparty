import { InlineSkeleton, TableSkeleton } from "@/components/loading/LoadingStates";
import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from 'react-router-dom';
import { apiFetch } from "@/config/api";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft,
  ChevronRight,
  IndianRupee,
  Calendar,
  Filter,
  Wallet2,
  RefreshCw,
} from "lucide-react";
import PayoutDetail from "@/components/organizer/PayoutDetail";
import UpcomingSettlements from '@/components/organizer/UpcomingSettlements';

const statusColors = {
  AUTO_APPROVED: "bg-blue-500/20 text-blue-300 border-blue-500/30 light:text-info",
  REVIEW_REQUIRED: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30 light:text-warning",
  APPROVED: "bg-blue-500/20 text-blue-400 border-blue-500/30 light:text-info",
  PENDING: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30 light:text-warning",
  PROCESSING: "bg-blue-500/20 text-blue-400 border-blue-500/30 light:text-info",
  COMPLETED: "bg-green-500/20 text-green-400 border-green-500/30 light:text-success",
  FAILED: "bg-red-500/20 text-red-400 border-red-500/30 light:text-destructive",
  RETRY_PENDING: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30 light:text-warning",
  RECONCILED: "bg-green-500/20 text-green-400 border-green-500/30 light:text-success",
  CANCELLED: "bg-red-500/20 text-red-400 border-red-500/30 light:text-destructive",
  REVERSED: "bg-red-500/20 text-red-400 border-red-500/30 light:text-destructive",
};

const formatStatus = (value) =>
  String(['COMPLETED', 'RECONCILED'].includes(value) ? 'PAID' : value || "UNKNOWN")
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const getPayoutAmount = (payout) => {
  const isEventPayout = Boolean(payout?.eventId || payout?.event);
  const snapshotAmount = Number(payout?.netPayoutAmount);
  if (isEventPayout && payout.netPayoutAmount != null && Number.isFinite(snapshotAmount)) {
    return snapshotAmount;
  }
  return Number(payout?.amount || 0);
};

const OrganizerPayouts = () => {
  const [payouts, setPayouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const { id: selectedPayoutId } = useParams();
  const navigate = useNavigate();
  const setSelectedPayoutId = id => navigate(id ? `/organizer/payouts/${id}` : '/organizer/payouts');
  const [balanceAdjustments, setBalanceAdjustments] = useState({ items: [], summary: null });
  const [balanceError, setBalanceError] = useState("");
  const [balanceLoading, setBalanceLoading] = useState(true);
  const limit = 20;

  const fetchPayouts = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ page, limit });
      if (statusFilter) params.append("status", statusFilter);
      const res = await apiFetch(`organizer/me/payouts?${params}`);
      if (res.success) {
        setPayouts(res.data.payouts);
        setTotalPages(res.data.pagination.totalPages);
        setTotal(res.data.pagination.total);
      }
    } catch (err) {
      setError(err.message || 'Unable to load payout history');
      console.error("Failed to fetch payouts:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchBalanceAdjustments = async () => {
    setBalanceLoading(true);
    setBalanceError("");
    try {
      const res = await apiFetch("organizer/me/balance-adjustments?limit=5");
      if (res.success) {
        setBalanceAdjustments({
          items: res.data?.items || [],
          summary: res.data?.summary || null,
        });
      }
    } catch (err) {
      setBalanceError(err.message || "Unable to load balance adjustments");
    } finally {
      setBalanceLoading(false);
    }
  };

  useEffect(() => {
    fetchPayouts();
  }, [page, statusFilter]);

  useEffect(() => {
    fetchBalanceAdjustments();
  }, []);

  if (selectedPayoutId) {
    return (
      <PayoutDetail
        payoutId={selectedPayoutId}
        onBack={() => setSelectedPayoutId(null)}
      />
    );
  }

  return (
    <div className="min-w-0 space-y-4 text-sm">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      </div>

      <UpcomingSettlements />

      {balanceError && <p role="alert" className="text-destructive">{balanceError} <button onClick={fetchBalanceAdjustments}>Retry</button></p>}
      <div className="bg-white/5 border border-white/10 rounded-xl p-4 light:bg-card light:border-border">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Wallet2 className="h-5 w-5 text-primary light:text-accent-foreground" />
              <h2 className="text-base font-semibold text-white light:text-foreground">Balance adjustments</h2>
            </div>
            <p className="mt-1 text-sm text-white/50 light:text-muted-foreground">
              Chargebacks or post-payout corrections are recovered from future payouts.
            </p>
          </div>
          <div className="text-left lg:text-right">
            <p className="text-xs text-white/40 light:text-muted-foreground">Open balance</p>
            <p className={`text-xl font-semibold tracking-tight ${balanceAdjustments.summary?.openRemainingAmountCents > 0 ? "text-yellow-300 light:text-warning" : "text-green-300 light:text-success"}`}>
              {balanceLoading ? <InlineSkeleton className="h-6 w-28" /> : balanceError ? "Unavailable" : `Rs. ${((balanceAdjustments.summary?.openRemainingAmountCents || 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
            </p>
            <p className="text-xs text-white/40 light:text-muted-foreground">
              {balanceLoading ? <InlineSkeleton /> : `${balanceAdjustments.summary?.openAdjustmentCount || 0} open adjustment(s)`}
            </p>
          </div>
        </div>
        {!balanceLoading && balanceAdjustments.items.length > 0 && (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {balanceAdjustments.items.slice(0, 3).map((adjustment) => (
              <div key={adjustment.id} className="rounded-lg border border-white/10 bg-black/10 p-3 light:border-border light:bg-surface">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-white light:text-foreground">{formatStatus(adjustment.adjustmentType)}</p>
                  <Badge className={`${statusColors[adjustment.status] || "bg-white/10 text-white/60 border-white/10 light:bg-muted light:text-muted-foreground light:border-border"} border text-xs`}>
                    {formatStatus(adjustment.status)}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-white/60 light:text-muted-foreground">
                  Remaining Rs. {(Number(adjustment.remainingAmountCents || 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </p>
                <p className="mt-1 truncate text-xs text-white/40 light:text-muted-foreground">{adjustment.reason || adjustment.chargebackReference || "Adjustment"}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden light:bg-card light:border-border">
        <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between light:border-border">
          <h2 className="text-base font-semibold text-white light:text-foreground">Payout history</h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
              <Filter aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
              <select
                aria-label="Filter payouts by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="min-h-11 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 sm:w-auto"
              >
                <option value="">All Status</option>
                <option value="REVIEW_REQUIRED">Review Required</option>
                <option value="APPROVED">Approved</option>
                <option value="PENDING">Pending</option>
                <option value="PROCESSING">Processing</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
                <option value="RETRY_PENDING">Retry Pending</option>
                <option value="RECONCILED">Reconciled</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="REVERSED">Reversed</option>
                <option value="AUTO_APPROVED">Scheduled automatically</option>
              </select>
            </div>
            <button type="button" aria-label="Refresh payout history" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-3 text-sm text-foreground transition hover:bg-muted disabled:opacity-50" disabled={loading} onClick={fetchPayouts}>
              <RefreshCw aria-hidden="true" className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
        {error && <p role="alert" className="px-4 pt-4 text-sm text-destructive">{error}</p>}
        {loading && !payouts.length ? (
          <TableSkeleton />
        ) : payouts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-white/40 light:text-muted-foreground">
            <IndianRupee className="w-8 h-8 mb-3 opacity-50" />
            <p className="text-sm font-medium">No payouts found</p>
            <p className="text-sm mt-1">Your payouts will appear here once processed.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full [&_th]:whitespace-nowrap [&_td:nth-child(1)]:whitespace-nowrap [&_td:nth-child(3)]:text-right [&_th:nth-child(3)]:text-right [&_td:nth-child(4)]:whitespace-nowrap">
              <thead>
                <tr className="border-b border-white/10 text-left text-xs text-white/50 uppercase tracking-wider light:border-border light:text-muted-foreground">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Bank</th>
                  <th className="px-4 py-3">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 light:divide-border">
                {payouts.map((payout) => (
                  <tr
                    key={payout.id}
                    onClick={() => setSelectedPayoutId(payout.id)}
                    className="hover:bg-white/5 cursor-pointer transition light:hover:bg-muted"
                  >
                    <td className="px-4 py-3 text-sm text-white/80 light:text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-white/40 light:text-muted-foreground" />
                        {payout.payoutDate
                          ? new Date(payout.payoutDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : new Date(payout.createdAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-white/70 light:text-muted-foreground">
                      <div>
                        <div className="max-w-[220px] truncate font-medium">
                          {payout.event?.title || "Organizer payout"}
                        </div>
                        <div className="text-xs text-white/40 light:text-muted-foreground">
                          {payout.invoiceNumber || payout.publicId || payout.id.slice(0, 8)}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-semibold tabular-nums text-white light:text-foreground">
                      Rs. {getPayoutAmount(payout).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        className={`${statusColors[payout.status] || ""} border text-xs`}
                      >
                        {formatStatus(payout.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm text-white/60 light:text-muted-foreground">
                      {payout.bank_details ? (
                        <div>
                          <div>{payout.bank_details.bankName}</div>
                          <div className="text-xs text-white/40 light:text-muted-foreground">
                            {payout.bank_details.accountNumberMasked || (payout.bank_details.accountNumberLast4 ? `****${payout.bank_details.accountNumberLast4}` : "Not available")}
                          </div>
                        </div>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-white/50 max-w-[200px] truncate light:text-muted-foreground">
                      {payout.failureReason || payout.blockedReason || payout.remarks || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-white/10 light:border-border">
            <span className="text-sm text-white/50 light:text-muted-foreground">
              Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
            </span>
            <div className="flex items-center gap-2">
              <button
                aria-label="Previous payout page"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-white/70 light:hover:bg-muted light:text-muted-foreground"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm text-white/70 light:text-muted-foreground">
                {page} / {totalPages}
              </span>
              <button
                aria-label="Next payout page"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed text-white/70 light:hover:bg-muted light:text-muted-foreground"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrganizerPayouts;
