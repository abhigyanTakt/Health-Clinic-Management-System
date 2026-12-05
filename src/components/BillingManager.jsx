import { useState } from 'react';
import {
  CreditCard,
  Plus,
  Download,
  Receipt,
  X,
  ArrowLeft,
  CheckCircle2,
  Printer,
} from 'lucide-react';
import { useClinicStore } from '../store/useClinicStore';
import { invoiceSchema } from '../lib/validations';
import { formatINR } from '../lib/currency';

export const BillingManager = ({
  mode = 'admin', // 'admin' | 'doctor' | 'patient'
  patientId = null,
  patientName = null,
  onBack = null,
  backLabel = 'Back to Dashboard',
}) => {
  const { invoices, patients, toggleInvoicePaid, payInvoice, searchQuery } = useClinicStore();

  const isPatientMode = mode === 'patient';

  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'paid' | 'due'
  const [isOpenAddInvoice, setIsOpenAddInvoice] = useState(false);
  const [payingInvoice, setPayingInvoice] = useState(null);
  const [selectedPayMethod, setSelectedPayMethod] = useState('Online/UPI');
  const [receiptInvoice, setReceiptInvoice] = useState(null);
  const [paymentToast, setPaymentToast] = useState('');

  const [formData, setFormData] = useState({
    patientId: patients[0]?.id || '',
    amount: 1000,
    paymentMethod: 'Insurance',
  });
  const [errors, setErrors] = useState({});

  const scopedInvoices = isPatientMode && patientId
    ? invoices.filter((inv) => inv.patientId === patientId)
    : invoices;

  const totalBilled = scopedInvoices.reduce((sum, i) => sum + Number(i.amount), 0);
  const totalPaid = scopedInvoices
    .filter((i) => i.status === 'paid')
    .reduce((sum, i) => sum + Number(i.amount), 0);
  const totalPending = scopedInvoices
    .filter((i) => i.status !== 'paid')
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const filteredInvoices = scopedInvoices.filter((inv) => {
    if (statusFilter === 'paid' && inv.status !== 'paid') return false;
    if (statusFilter === 'due' && inv.status === 'paid') return false;

    const patient = patients.find((p) => p.id === inv.patientId);
    if (searchQuery && !isPatientMode) {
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
          message: `Generated invoice ${newInvoice.invoiceNumber} for ${formatINR(newInvoice.amount)}.`,
          type: 'billing',
          time: 'Just now',
          read: false,
        },
        ...state.notifications,
      ],
    }));
    useClinicStore.getState().persistState();

    setErrors({});
    setIsOpenAddInvoice(false);
  };

  const handleConfirmPayment = (e) => {
    e.preventDefault();
    if (!payingInvoice) return;
    payInvoice(payingInvoice.id, selectedPayMethod);
    setPaymentToast(
      `Payment of ${formatINR(payingInvoice.amount, { decimals: true })} completed via ${selectedPayMethod}.`
    );
    setPayingInvoice(null);
    setTimeout(() => setPaymentToast(''), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#FFFFFF] tracking-tight flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#FFFFFF]" />
            {isPatientMode ? 'My Billing & Payments' : 'Billing, Invoicing & Accounting'}
          </h2>
          <p className="text-xs text-zinc-400">
            {isPatientMode
              ? 'View consultation invoices, pay pending dues via UPI/Card/Insurance, and download receipts'
              : 'Automated clinic statements, insurance claims reconciliation, and payment status tracking'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {!isPatientMode && (
            <button
              onClick={() => setIsOpenAddInvoice(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-semibold shadow-md shadow-white/10 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Generate Statement</span>
            </button>
          )}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#18181B] hover:bg-white/10 border border-white/15 text-[#FFFFFF] text-xs font-semibold transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>
          )}
        </div>
      </div>

      {paymentToast && (
        <div className="p-3.5 rounded-xl bg-white/10 border border-white/25 text-xs text-[#FFFFFF] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{paymentToast}</span>
        </div>
      )}

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#121214] border border-white/10 p-4 backdrop-blur-md">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            {isPatientMode ? 'Total Billed' : 'Total Invoiced'}
          </span>
          <span className="text-2xl font-extrabold text-[#FFFFFF] mt-1 block">
            {formatINR(totalBilled)}
          </span>
          <span className="text-xs text-zinc-500 mt-1 block">
            Across {scopedInvoices.length} {scopedInvoices.length === 1 ? 'invoice' : 'invoices'}
          </span>
        </div>

        <div className="rounded-2xl bg-[#121214] border border-white/10 p-4 backdrop-blur-md">
          <span className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider block">
            {isPatientMode ? 'Total Paid' : 'Collected Revenue'}
          </span>
          <span className="text-2xl font-extrabold text-[#FFFFFF] mt-1 block">
            {formatINR(totalPaid)}
          </span>
          <span className="text-xs text-zinc-500 mt-1 block">Processed &amp; Reconciled</span>
        </div>

        <div className="rounded-2xl bg-[#121214] border border-white/10 p-4 backdrop-blur-md">
          <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider block">
            Pending Balance
          </span>
          <span className="text-2xl font-extrabold text-zinc-200 mt-1 block">
            {formatINR(totalPending)}
          </span>
          <span className="text-xs text-zinc-500 mt-1 block">
            {isPatientMode ? 'Available for UPI / Card settlement' : 'Awaiting patient / insurer remittance'}
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-2">
        {[
          { id: 'all', label: `All (${scopedInvoices.length})` },
          { id: 'due', label: `Pending / Unpaid (${scopedInvoices.filter((i) => i.status !== 'paid').length})` },
          { id: 'paid', label: `Paid (${scopedInvoices.filter((i) => i.status === 'paid').length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              statusFilter === tab.id
                ? 'bg-[#FFFFFF] text-[#0B0B0C]'
                : 'bg-[#121214] text-zinc-400 hover:text-[#FFFFFF] border border-white/10'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Invoices List */}
      <div className="overflow-hidden rounded-2xl bg-[#121214] border border-white/10 backdrop-blur-md shadow-xl">
        <div className="divide-y divide-white/10">
          {filteredInvoices.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 text-sm">
              No invoices found matching this filter.
            </div>
          ) : (
            filteredInvoices.map((inv) => {
              const patient = patients.find((p) => p.id === inv.patientId);
              const isPaid = inv.status === 'paid';

              return (
                <div
                  key={inv.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.04] transition"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border ${
                        isPaid
                          ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                          : 'bg-white/10 text-[#FFFFFF] border-white/20'
                      }`}
                    >
                      <Receipt className="w-5 h-5" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-[#FFFFFF]">
                          {inv.invoiceNumber}
                        </span>
                        <span className="text-zinc-500">•</span>
                        <span className="font-semibold text-[#FFFFFF] text-sm">
                          {patient?.fullName || patientName || 'Patient'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            isPaid
                              ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                              : 'bg-white/10 text-zinc-200 border-white/20'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                        <span>Method: <strong className="text-zinc-200">{inv.paymentMethod}</strong></span>
                        <span>Due: <strong className="text-zinc-200">{inv.dueDate}</strong></span>
                        {inv.paidAt && (
                          <span className="text-zinc-300">
                            Paid on: {inv.paidAt.split('T')[0]}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="text-right">
                      <span className="text-base font-extrabold text-[#FFFFFF] block">
                        {formatINR(inv.amount, { decimals: true })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isPatientMode ? (
                        !isPaid && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPayMethod(inv.paymentMethod || 'Online/UPI');
                              setPayingInvoice(inv);
                            }}
                            className="px-3.5 py-1.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-sm transition cursor-pointer"
                          >
                            Pay Now
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleInvoicePaid(inv.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            isPaid
                              ? 'bg-[#18181B] text-zinc-300 hover:text-[#FFFFFF] border-white/15'
                              : 'bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] border-[#FFFFFF] shadow-sm'
                          }`}
                        >
                          {isPaid ? 'Mark Unpaid' : 'Mark as Paid'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setReceiptInvoice(inv)}
                        className="p-1.5 rounded-lg bg-[#18181B] hover:bg-white/15 text-zinc-300 hover:text-[#FFFFFF] border border-white/10 transition cursor-pointer"
                        title="View & Download Statement"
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

      {/* Patient Payment Modal */}
      {payingInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#121214] border border-white/15 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                <span>Pay Clinic Invoice</span>
              </h3>
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className="text-zinc-400 hover:text-[#FFFFFF] p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#0B0B0C] border border-white/10 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono text-zinc-400 block">
                  {payingInvoice.invoiceNumber}
                </span>
                <span className="text-xs text-zinc-300">Due: {payingInvoice.dueDate}</span>
              </div>
              <span className="text-xl font-extrabold text-[#FFFFFF]">
                {formatINR(payingInvoice.amount, { decimals: true })}
              </span>
            </div>

            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                  Select Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Online/UPI', 'Credit Card', 'Debit Card', 'Insurance'].map((method) => (
                    <button
                      type="button"
                      key={method}
                      onClick={() => setSelectedPayMethod(method)}
                      className={`p-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        selectedPayMethod === method
                          ? 'bg-[#FFFFFF] text-[#0B0B0C] border-[#FFFFFF]'
                          : 'bg-[#0B0B0C] text-zinc-300 border-white/15 hover:border-white/40'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayingInvoice(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-[#FFFFFF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold transition cursor-pointer"
                >
                  Confirm &amp; Pay {formatINR(payingInvoice.amount)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Preview / Print Modal */}
      {receiptInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#121214] border border-white/15 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#FFFFFF]" />
                <h3 className="text-base font-bold text-[#FFFFFF]">Clinic Invoice Statement</h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
                className="text-zinc-400 hover:text-[#FFFFFF] p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-[#0B0B0C] border border-white/10 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-zinc-400">Invoice Number:</span>
                <span className="font-mono font-bold text-[#FFFFFF]">{receiptInvoice.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Patient:</span>
                <span className="text-[#FFFFFF] font-semibold">
                  {patients.find((p) => p.id === receiptInvoice.patientId)?.fullName || patientName || 'Patient'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Status:</span>
                <span className="uppercase font-bold text-[#FFFFFF]">{receiptInvoice.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Payment Method:</span>
                <span className="text-zinc-200">{receiptInvoice.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Due Date:</span>
                <span className="text-zinc-200">{receiptInvoice.dueDate}</span>
              </div>
              {receiptInvoice.paidAt && (
                <div className="flex justify-between">
                  <span className="text-zinc-400">Paid Date:</span>
                  <span className="text-zinc-200">{receiptInvoice.paidAt.split('T')[0]}</span>
                </div>
              )}
              <div className="pt-2.5 border-t border-white/10 flex justify-between items-center text-sm font-extrabold text-[#FFFFFF]">
                <span>Total Amount (INR):</span>
                <span>{formatINR(receiptInvoice.amount, { decimals: true })}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-[#FFFFFF]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Invoice Modal (Admin / Doctor) */}
      {isOpenAddInvoice && !isPatientMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl bg-[#121214] border border-white/15 shadow-2xl p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <h3 className="text-base font-bold text-[#FFFFFF] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#FFFFFF]" />
                Generate Clinical Invoice
              </h3>
              <button onClick={() => setIsOpenAddInvoice(false)} className="text-zinc-400 hover:text-[#FFFFFF] p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Patient</label>
                <select
                  value={formData.patientId}
                  onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Amount (₹ INR)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
                />
                {errors.amount && <p className="text-[11px] text-rose-400 mt-1">{errors.amount}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Payment Method</label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="w-full rounded-xl bg-[#0B0B0C] border border-white/15 text-xs px-3 py-2 text-[#FFFFFF] focus:outline-none focus:border-white/50"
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
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-[#FFFFFF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-zinc-200 text-[#0B0B0C] text-xs font-bold shadow-lg shadow-white/10 transition"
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
