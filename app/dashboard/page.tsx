'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';

export default function DashboardPage() {
  const [providers, setProviders] = useState<any[]>([]);
  const [pendingLeads, setPendingLeads] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [liveStatus, setLiveStatus] = useState('Connecting...');
  const [pageMap, setPageMap] = useState<Record<number, number>>({});

  const fetchData = useCallback(async () => {
    const res = await fetch('/api/leads', { cache: 'no-store' });
    const data = await res.json();
    setProviders(data.providers || []);
    setPendingLeads(data.pendingLeads || []);
  }, []);

  useEffect(() => {
    fetchData();

    const evtSource = new EventSource('/api/events');
    evtSource.onopen = () => setLiveStatus('Live (SSE Connected)');
    evtSource.onmessage = (event) => {
      const parsed = JSON.parse(event.data);
      if (parsed.type === 'LEAD_CREATED' || parsed.type === 'QUOTA_RESET') {
        fetchData();
      }
    };
    evtSource.onerror = () => setLiveStatus('Live (Auto-Sync)');

    const interval = setInterval(fetchData, 3000);

    return () => {
      evtSource.close();
      clearInterval(interval);
    };
  }, [fetchData]);

  const LEADS_PER_PAGE = 4;

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-5 rounded-xl shadow-sm mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Provider Lead Distribution Dashboard</h1>
            <p className="text-xs text-emerald-600 font-semibold mt-1">● {liveStatus}</p>
          </div>
          <div className="flex gap-3">
            <Link href="/request-service" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium">
              + New Enquiry
            </Link>
            <Link href="/test-tools" className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium">
              Test Tools
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 mb-6">
          <input
            type="text"
            placeholder="Search customer name, mobile, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 min-w-[240px] bg-white border rounded-lg px-4 py-2 text-slate-900"
          />
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="bg-white border rounded-lg px-4 py-2 text-slate-900"
          >
            <option value="ALL">All Services</option>
            <option value="Service 1">Service 1</option>
            <option value="Service 2">Service 2</option>
            <option value="Service 3">Service 3</option>
          </select>
        </div>

        {pendingLeads.length > 0 && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 mb-6">
            <h2 className="font-bold text-amber-800 mb-2">
              ⚠️ Pending Lead Allocations ({pendingLeads.length})
            </h2>
            <div className="space-y-2 text-sm text-amber-900">
              {pendingLeads.map((pl) => (
                <div key={pl.id} className="bg-white p-2.5 rounded border border-amber-200">
                  <strong>{pl.customerName}</strong> ({pl.mobileNumber}) - {pl.serviceType} |{' '}
                  <span className="text-red-600 font-medium">{pl.pendingReason}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {providers.map((prov) => {
            const remaining = prov.monthlyQuota - prov.usedQuota;
            const filteredAllocs = prov.allocations.filter((a: any) => {
              const matchesService = serviceFilter === 'ALL' || a.lead.serviceType === serviceFilter;
              const q = search.toLowerCase();
              const matchesSearch =
                a.lead.customerName.toLowerCase().includes(q) ||
                a.lead.mobileNumber.includes(q) ||
                a.lead.city.toLowerCase().includes(q);
              return matchesService && matchesSearch;
            });

            const currentPage = pageMap[prov.id] || 1;
            const totalPages = Math.max(1, Math.ceil(filteredAllocs.length / LEADS_PER_PAGE));
            const paginated = filteredAllocs.slice(
              (currentPage - 1) * LEADS_PER_PAGE,
              currentPage * LEADS_PER_PAGE
            );

            return (
              <div key={prov.id} className="bg-white rounded-xl shadow-sm border p-5 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start border-b pb-3 mb-3">
                    <div>
                      <h2 className="text-lg font-bold text-slate-800">{prov.name}</h2>
                      <p className="text-xs text-slate-500">Offers: {prov.services.join(', ')}</p>
                    </div>
                    <span
                      className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                        remaining > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}
                    >
                      Remaining: {remaining} / {prov.monthlyQuota}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-2 rounded-lg mb-4 text-xs">
                    <div>
                      <span className="text-slate-500 block">Monthly Quota</span>
                      <strong className="text-slate-800 text-sm">{prov.monthlyQuota}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Total Received</span>
                      <strong className="text-blue-600 text-sm">{prov.usedQuota}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Remaining</span>
                      <strong className="text-emerald-600 text-sm">{remaining}</strong>
                    </div>
                  </div>

                  <div className="space-y-2 min-h-[160px]">
                    {paginated.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-8">No leads received yet.</p>
                    ) : (
                      paginated.map((alloc: any) => (
                        <div key={alloc.id} className="border rounded-lg p-2.5 text-xs bg-slate-50">
                          <div className="flex justify-between font-semibold text-slate-800">
                            <span>
                              {alloc.lead.customerName} ({alloc.lead.mobileNumber})
                            </span>
                            <span className="text-blue-600">{alloc.lead.serviceType}</span>
                          </div>
                          <p className="text-slate-600 mt-1">
                            📍 {alloc.lead.city} — {alloc.lead.description}
                          </p>
                          <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                            <span>{new Date(alloc.createdAt).toLocaleString()}</span>
                            <span
                              className={
                                alloc.notificationStatus === 'FAILED' ? 'text-red-600 font-bold' : 'text-green-600'
                              }
                            >
                              Email: {alloc.notificationStatus}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {totalPages > 1 && (
                  <div className="flex justify-between items-center mt-4 pt-2 border-t text-xs">
                    <button
                      disabled={currentPage === 1}
                      onClick={() => setPageMap({ ...pageMap, [prov.id]: currentPage - 1 })}
                      className="px-2 py-1 border rounded disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <span>
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      disabled={currentPage === totalPages}
                      onClick={() => setPageMap({ ...pageMap, [prov.id]: currentPage + 1 })}
                      className="px-2 py-1 border rounded disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}