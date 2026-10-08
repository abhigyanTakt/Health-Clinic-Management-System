import { useState } from 'react';
import {
  CreditCard,
  Plus,
  Download,
  Receipt,
  X,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { invoiceSchema } from '../lib/validations';

export const BillingManager = () => {
  const { invoices, patients, toggleInvoicePaid, searchQuery } = useClinicStore();

  const [isOpenAddInvoice, setIsOpenAddInvoice] = useState(false);
  const [formData, setFormData] = useState({
    patientId: patients[0]?.id || '',
    amount: 100,
    paymentMethod: 'Insurance',
  });
  const [errors, setErrors] = useState({});

  const totalBilled = invoices.reduce((sum, i) => sum + Number(i.amount), 0);
  const totalPaid = invoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + Number(i.amount), 0);
  const totalPending = invoices
    .filter((i) => i.status !== 'paid')
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const filteredInvoices = invoices.filter((inv) => {
    const patient = patients.find((p) => p.id === inv.patientId);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const numMatch = inv.invoiceNumber.toLowerCase().includes(q);
      const nameMatch = patient?.fullName.toLowerCase().includes(q);
      if (!numMatch && !nameMatch) return false;
    }
    return true;
  });

  const handleCreateInvoice = (e) => {
    e.preventDefault();
    const result = invoiceSchema.safeParse({
      ...formData,
      amount: Number(formData.amount),
    });

    if (!result.success) {
      const formattedErrors = {};
      result.error.errors.forEach((err) => {
        formattedErrors[err.path[0]] = err.message;
      });
      setErrors(formattedErrors);
      return;
    }

    const newInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-${Date.now().toString().slice(-5)}`,
      patientId: formData.patientId,
      amount: Number(formData.amount),
      status: 'pending',
      paymentMethod: formData.paymentMethod,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      paidAt: null,
    };

    useClinicStore.setState((state) => ({
      invoices: [newInvoice, ...state.invoices],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          title: 'Invoice Issued',
          message: `Generated invoice ${newInvoice.invoiceNumber} for $${newInvoice.amount}.`,
          type: 'billing',
          time: 'Just now',
          read: false,
        },
        ...state.notifications,
      ],
    }));
    useClinicStore.getState().persistState();

    setIsOpenAddInvoice(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-sky-400" />
            Billing, Invoicing & Free-Tier Accounting
          </h2>
          <p className="text-xs text-slate-400">
            Automated clinic statements, insurance claims reconciliation, and payment status tracking
          </p>
        </div>

        <button
          onClick={() => setIsOpenAddInvoice(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shadow-md shadow-sky-600/20 transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Generate Statement</span>
        </button>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 backdrop-blur-md">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
            Total Invoiced
          </span>
          <span className="text-2xl font-extrabold text-white mt-1 block">
            ${totalBilled.toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 mt-1 block">Across {invoices.length} clinic encounters</span>
        </div>

        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 backdrop-blur-md">
          <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider block">
            Collected Revenue
          </span>
          <span className="text-2xl font-extrabold text-emerald-400 mt-1 block">
            ${totalPaid.toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 mt-1 block">Processed & Reconciled</span>
        </div>

        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-4 backdrop-blur-md">
          <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider block">
            Pending Balance
          </span>
          <span className="text-2xl font-extrabold text-amber-400 mt-1 block">
            ${totalPending.toLocaleString()}
          </span>
          <span className="text-xs text-slate-500 mt-1 block">Awaiting patient / insurer remittance</span>
        </div>
      </div>

      {/* Invoices List */}
      <div className="overflow-hidden rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-md shadow-xl">
        <div className="divide-y divide-slate-800/60">
          {filteredInvoices.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-sm">
              No invoices found matching query.
            </div>
          ) : (
            filteredInvoices.map((inv) => {
              const patient = patients.find((p) => p.id === inv.patientId);
              const isPaid = inv.status === 'paid';

              return (
                <div
                  key={inv.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-800/40 transition"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                        isPaid
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      <Receipt className="w-5 h-5" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-sky-400">
                          {inv.invoiceNumber}
                        </span>
                        <span className="text-slate-500">•</span>
                        <span className="font-semibold text-white text-sm">
                          {patient?.fullName || 'Patient'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            isPaid
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                        <span>Method: <strong className="text-slate-300">{inv.paymentMethod}</strong></span>
                        <span>Due: <strong className="text-slate-300">{inv.dueDate}</strong></span>
                        {inv.paidAt && (
                          <span className="text-emerald-400">
                            Paid on: {inv.paidAt.split('T')[0]}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="text-right">
                      <span className="text-base font-extrabold text-white block">
                        ${Number(inv.amount).toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleInvoicePaid(inv.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                          isPaid
                            ? 'bg-slate-800 text-slate-300 hover:text-white border-slate-700'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-sm shadow-emerald-600/30'
                        }`}
                      >
                        {isPaid ? 'Mark Unpaid' : 'Mark as Paid'}
                      </button>

                      <button
                        onClick={() => window.print()}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                        title="Download Statement"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Create Invoice Modal */}
      {isOpenAddInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Receipt className="w-4 h-4 text-sky-400" />
                Generate Clinical Invoice
              </h3>
              <button onClick={() => setIsOpenAddInvoice(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Patient</label>
                <select
                  value={formData.patientId}
                  onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Amount ($ USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                />
                {errors.amount && <p className="text-[11px] text-rose-400 mt-1">{errors.amount}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Payment Method</label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-xs px-3 py-2 text-slate-200 focus:outline-none focus:border-sky-500"
                >
                  <option value="Insurance">Insurance Claim</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Online/UPI">Online / UPI</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsOpenAddInvoice(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shadow-lg shadow-sky-600/30 transition"
                >
                  Issue Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
