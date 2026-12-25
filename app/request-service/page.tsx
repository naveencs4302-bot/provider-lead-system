'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function RequestServicePage() {
  const [form, setForm] = useState({
    customerName: '',
    mobileNumber: '',
    city: '',
    serviceType: '',
    description: '',
  });
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setLoading(false);

    if (data.success) {
      const assigned = data.lead.allocations.map((a: any) => a.provider.name).join(', ');
      setStatus({
        type: 'success',
        msg:
          data.lead.status === 'ALLOCATED'
            ? `Enquiry Submitted! Assigned to: ${assigned}`
            : `Enquiry Saved as Pending: ${data.lead.pendingReason}`,
      });
      setForm({ customerName: '', mobileNumber: '', city: '', serviceType: '', description: '' });
    } else {
      setStatus({ type: 'error', msg: data.error || 'Submission failed' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 flex flex-col items-center">
      <div className="w-full max-w-lg bg-white rounded-xl shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Request a Service</h1>
          <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
            View Live Dashboard →
          </Link>
        </div>

        {status && (
          <div
            className={`p-3 rounded-lg mb-4 text-sm font-medium ${
              status.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}
          >
            {status.msg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Customer Name *</label>
            <input
              required
              type="text"
              value={form.customerName}
              onChange={(e) => setForm({ ...form, customerName: e.target.value })}
              className="mt-1 w-full border rounded-lg p-2.5 text-slate-900"
              placeholder="e.g. Naveen Kumar"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Mobile Number *</label>
            <input
              required
              type="tel"
              pattern="[0-9]{10}"
              value={form.mobileNumber}
              onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
              className="mt-1 w-full border rounded-lg p-2.5 text-slate-900"
              placeholder="10-digit mobile number"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">City *</label>
            <input
              required
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="mt-1 w-full border rounded-lg p-2.5 text-slate-900"
              placeholder="e.g. Bengaluru"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Service Type (Optional)</label>
            <select
              value={form.serviceType}
              onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
              className="mt-1 w-full border rounded-lg p-2.5 text-slate-900"
            >
              <option value="">-- Select Service (Defaults to Service 1) --</option>
              <option value="Service 1">Service 1</option>
              <option value="Service 2">Service 2</option>
              <option value="Service 3">Service 3</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Requirement Description *</label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 w-full border rounded-lg p-2.5 text-slate-900"
              placeholder="Describe your packing & moving requirement..."
            />
          </div>

          <button
            disabled={loading}
            type="submit"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg transition"
          >
            {loading ? 'Distributing Lead...' : 'Submit Enquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}