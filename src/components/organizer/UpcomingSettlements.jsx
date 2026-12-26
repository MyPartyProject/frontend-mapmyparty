import { TableSkeleton, InlineSkeleton } from "@/components/loading/LoadingStates";
import { useAuth } from '@/contexts/AuthContext';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/config/api';

const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(value);

export default function UpcomingSettlements({ admin = false }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const { data, error, isFetching, refetch } = useQuery({
    queryKey: ['upcoming-settlements-sales-v2', user?.id, admin, page],
    queryFn: async () => {
      const result = await apiFetch(`${admin ? 'admin' : 'organizer/me'}/settlements?page=${page}&limit=20`);
      if (!result.success) throw new Error(result.message || 'Unable to load settlements');
      return result.data;
    },
    refetchOnWindowFocus: true,
  });
  const items = data?.items || [];
  return <section className={admin ? "space-y-3 rounded-xl border border-border bg-card p-4" : "space-y-3 rounded-xl border border-white/10 bg-white/5 p-4 text-sm light:border-border light:bg-card [&_h2]:text-base [&_h3]:text-sm [&_h3]:break-words [&_article]:bg-black/10 light:[&_article]:bg-surface [&_article]:space-y-3 [&_article]:min-w-0 [&_dl]:border-y [&_dl]:border-border [&_dl]:py-3 [&_dl]:gap-x-4 [&_dl]:gap-y-3 sm:[&_dl]:grid-cols-3 [&_dd]:mt-1 [&_dd]:font-medium [&_dd]:tabular-nums [&_button]:rounded-lg [&_button]:border [&_button]:border-border [&_button:disabled]:opacity-50"}>
    <div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold">Upcoming and blocked settlements</h2><button type="button" className="min-h-11 px-3 text-sm text-primary" disabled={isFetching} onClick={() => refetch()}>{isFetching ? <InlineSkeleton /> : 'Refresh'}</button></div>
    <p className="text-sm text-muted-foreground">Eligible payouts are processed automatically seven days after the event ends. Verified GST and a verified bank account are required. Bank processing can take additional time.</p>
    {admin && data?.automation && <p className="text-sm">Release mode: {data.automation.releaseMode}. Transfer execution: {data.automation.executionEnabled ? 'Enabled' : 'Disabled'}.</p>}
    {error ? <p role="alert" className="text-sm text-destructive">{error.message} Use Refresh to retry.</p> : <>
      {isFetching && !data && <TableSkeleton rows={3} />}
      {!isFetching && !items.length && <p className="text-sm text-muted-foreground">No upcoming settlements on this page.</p>}
      {items.map(item => <article key={item.event.id} className="space-y-2 rounded-lg border border-border p-3">
        <div className="flex flex-wrap justify-between gap-2"><h3 className="text-sm font-medium break-words">{item.event.title}</h3><span className="text-sm">{item.status.replaceAll('_', ' ')}</span></div>
        {admin && <p className="text-sm text-muted-foreground">Organizer: {item.event.organizer?.name || item.event.organizer?.id || 'Unavailable'}</p>}
        <p className="font-semibold">{item.isEstimate ? 'Estimated payout' : 'Payout'}: {item.totals ? money(item.totals.netPayoutAmount) : 'Unavailable'}</p>
        {item.totals && <dl className="grid grid-cols-2 gap-2 text-sm">{[['Ticket sales', item.totals.grossTicketSales], ['Refunds', item.totals.refundAmount], ['Pending refunds', item.totals.refundReserveAmount], ['Platform fee', item.totals.platformFeeAmount], ['GST on fee', item.totals.gstTotal], ['Balance deductions', item.totals.organizerBalanceAdjustmentAmount], ['Manual corrections', (item.totals.manualAdjustmentCents || 0) / 100]].map(([label, value]) => <div key={label}><dt className="text-muted-foreground">{label}</dt><dd>{money(value || 0)}</dd></div>)}</dl>}
        <p className="text-sm">Eligible from: {item.eligibleAt ? new Date(item.eligibleAt).toLocaleString('en-IN') : 'Unavailable'} · Bank: {item.bankAccountMasked || 'Not ready'}</p>
        {item.blockers.map((blocker, index) => <p key={`${blocker.code}-${index}`} className="text-sm text-muted-foreground">{blocker.message}</p>)}
      </article>)}
      <div className="flex items-center justify-between text-sm"><button className="min-h-11 px-3" disabled={page <= 1 || isFetching} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {Math.max(1, data?.pagination?.totalPages || 1)}</span><button className="min-h-11 px-3" disabled={page >= (data?.pagination?.totalPages || 1) || isFetching} onClick={() => setPage(page + 1)}>Next</button></div>
    </>}
  </section>;
}
