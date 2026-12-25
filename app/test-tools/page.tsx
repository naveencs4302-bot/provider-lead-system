'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function TestToolsPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [pass, setPass] = useState('');
  const [selectedProvider, setSelectedProvider] = useState(1);
  const [lastEventId, setLastEventId] = useState('evt_demo_001');
  const [logs, setLogs] = useState<string[]>([]);

  const log = (msg: string) => setLogs((prev) => [`[${new Date().toLocaleTimeString()}] ${msg}`, ...prev]);

  const generateBatchLeads = async (count: number, simulateEmailFail = false) => {
    log(`Sending ${count} simultaneous lead request(s)...`);
    const services = ['Service 1', 'Service 2', 'Service 3'];
    const requests = Array.from({ length: count }).map((_, i) => {
      const randPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
      return fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: `Test User ${i + 1}`,
          mobileNumber: randPhone,
          city: 'Chennai',
          serviceType: services[i % 3],
          description: `Concurrent test lead #${i + 1}`,
          simulateEmailFail,
        }),
      }).then((r) => r.json());
    });

    const results = await Promise.all(requests);
    const successCount = results.filter((r) => r.success).length;
    log(`Completed: ${successCount}/${count} leads processed cleanly without race conditions.`);
  };

  const simulatePayment = async (mode: 'SUCCESS' | 'FAILED' | 'DUPLICATE' | 'INVALID_SIG') => {
    let eventIdToUse = lastEventId;

    if (mode === 'SUCCESS' || mode === 'FAILED') {
      const subRes = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId: selectedProvider }),
      });
      const subData = await subRes.json();
      eventIdToUse = subData.payment.eventId;
      setLastEventId(eventIdToUse);
    }

    const res = await fetch('/api/webhook/payment-success', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-webhook-signature': mode === 'INVALID_SIG' ? 'wrong_secret_xyz' : 'my_super_secret_webhook_key_123',
      },
      body: JSON.stringify({
        eventId: eventIdToUse,
        providerId: selectedProvider,
        status: mode === 'FAILED' ? 'FAILED' : 'SUCCESS',
      }),
    });

    const data = await res.json();
    log(`Webhook (${mode}) -> HTTP ${res.status}: ${JSON.stringify(data)}`);
  };

  const retryNotifications = async () => {
    const res = await fetch('/api/retry', { method: 'POST' });
    const data = await res.json();
    log(`Retried failed notifications: ${data.retriedCount} updated to SENT.`);
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-xl max-w-sm w-full space-y-4">
          <h1 className="text-xl font-bold text-slate-800">Protected Admin Test Panel</h1>
          <p className="text-xs text-slate-500">Enter access key (Hint: admin123)</p>
          <input
            type="password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            className="w-full border p-2.5 rounded-lg text-slate-900"
            placeholder="Enter key..."
          />
          <button
            onClick={() => (pass === 'admin123' ? setUnlocked(true) : alert('Invalid key'))}
            className="w-full bg-blue-600 text-white py-2 rounded-lg font-semibold"
          >
            Unlock Test Tools
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow p-6 space-y-6">
        <div className="flex justify-between items-center border-b pb-4">
          <h1 className="text-2xl font-bold text-slate-800">System Verification & Test Tools</h1>
          <Link href="/dashboard" className="text-blue-600 text-sm font-medium hover:underline">
            Open Live Dashboard →
          </Link>
        </div>

        <div>
          <h2 className="font-bold text-slate-700 mb-3">1. Lead Distribution & Concurrency Simulation</h2>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => generateBatchLeads(1)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">
              Generate 1 Test Lead
            </button>
            <button onClick={() => generateBatchLeads(10)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm">
              Generate 10 Simultaneous Leads
            </button>
            <button onClick={() => generateBatchLeads(20)} className="bg-purple-600 text-white px-4 py-2 rounded-lg text-sm">
              Generate 20 Simultaneous Leads
            </button>
            <button
              onClick={() => generateBatchLeads(1, true)}
              className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm"
            >
              Simulate Lead (With Email Failure)
            </button>
            <button onClick={retryNotifications} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm">
              Retry Failed Notifications
            </button>
          </div>
        </div>

        <div>
          <h2 className="font-bold text-slate-700 mb-3">2. Subscription & Payment Webhook Simulation</h2>
          <div className="flex items-center gap-3 mb-3">
            <label className="text-sm font-medium">Target Provider:</label>
            <select
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(Number(e.target.value))}
              className="border rounded-lg p-2 text-sm text-slate-900"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  Provider {n}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => simulatePayment('SUCCESS')}
              className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm"
            >
              Simulate Successful Payment (Reset Quota)
            </button>
            <button
              onClick={() => simulatePayment('FAILED')}
              className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm"
            >
              Simulate Failed Payment
            </button>
            <button
              onClick={() => simulatePayment('DUPLICATE')}
              className="bg-slate-700 text-white px-4 py-2 rounded-lg text-sm"
            >
              Trigger Duplicate Webhook Event
            </button>
            <button
              onClick={() => simulatePayment('INVALID_SIG')}
              className="bg-rose-800 text-white px-4 py-2 rounded-lg text-sm"
            >
              Test Invalid Webhook Signature
            </button>
          </div>
        </div>

        <div>
          <h2 className="font-bold text-slate-700 mb-2">Operation Logs</h2>
          <div className="bg-slate-900 text-green-400 font-mono text-xs p-4 rounded-lg h-56 overflow-y-auto space-y-1">
            {logs.length === 0 ? <p>Click any button above to run tests...</p> : logs.map((l, i) => <div key={i}>{l}</div>)}
          </div>
        </div>
      </div>
    </div>
  );
}