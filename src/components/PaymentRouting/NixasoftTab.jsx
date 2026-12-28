import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "react-toastify";
import {
  checkNixasoftBeneficiary,
  checkNixasoftPayout,
  errorMessage,
  getNixasoftBalance,
  getNixasoftBeneficiaries,
  getNixasoftOverview,
  getNixasoftPayouts,
} from "./routingApi";

const FILTERS = [
  { key: "ALL", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "WAITING", label: "Waiting" },
  { key: "FAILED", label: "Refused" },
];

const STATUS = {
  NOT_SENT: { label: "Not sent yet", style: "bg-gray-100 text-gray-700" },
  SENDING: { label: "Sending", style: "bg-gray-100 text-gray-700" },
  UNKNOWN: { label: "Confirming", style: "bg-purple-100 text-purple-700" },
  PENDING: { label: "Waiting for Nixasoft", style: "bg-amber-100 text-amber-700" },
  ACTIVE: { label: "Active", style: "bg-green-100 text-green-700" },
  FAILED: { label: "Refused", style: "bg-red-100 text-red-700" },
};

const BALANCES = [
  { key: "main", label: "Main balance", hint: "Payouts are paid from this" },
  { key: "upi", label: "UPI balance" },
  { key: "pg", label: "PG balance" },
  { key: "lock", label: "On hold" },
];

const SIZE = 15;
const PAYOUT_SIZE = 10;
const EMPTY = { content: [], totalPages: 0, totalElements: 0 };

const money = (value) =>
  value === null || value === undefined
    ? "-"
    : `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (value) => (value ? new Date(value).toLocaleString("en-IN") : "-");

/** Our balance at Nixasoft, the payouts still waiting for their result, and whether each saved bank account can be paid through them. */
const NixasoftTab = () => {
  const [overview, setOverview] = useState(null);
  const [balance, setBalance] = useState(null);
  const [loadingBalance, setLoadingBalance] = useState(false);
  const [filter, setFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState(EMPTY);
  const [busy, setBusy] = useState(null);
  const [payoutPage, setPayoutPage] = useState(0);
  const [payouts, setPayouts] = useState(EMPTY);
  const [checking, setChecking] = useState(null);

  const loadBalance = useCallback(async () => {
    setLoadingBalance(true);
    try {
      setBalance(await getNixasoftBalance());
    } catch (err) {
      setBalance({ fetched: false, message: errorMessage(err, "Could not get the balance") });
    } finally {
      setLoadingBalance(false);
    }
  }, []);

  const loadList = useCallback(async () => {
    try {
      const [summary, list] = await Promise.all([getNixasoftOverview(), getNixasoftBeneficiaries(filter, page, SIZE)]);
      setOverview(summary);
      setRows(list || EMPTY);
    } catch (err) {
      toast.error(errorMessage(err, "Could not load the Nixasoft accounts"));
    }
  }, [filter, page]);

  const loadPayouts = useCallback(async () => {
    try {
      const list = (await getNixasoftPayouts(payoutPage, PAYOUT_SIZE)) || EMPTY;
      // the last one on a later page was just settled: go back a page
      if (list.content.length === 0 && payoutPage > 0) return setPayoutPage(payoutPage - 1);
      setPayouts(list);
    } catch (err) {
      toast.error(errorMessage(err, "Could not load the pending payouts"));
    }
  }, [payoutPage]);

  useEffect(() => {
    loadBalance();
  }, [loadBalance]);

  useEffect(() => {
    loadPayouts();
  }, [loadPayouts]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  const check = async (row) => {
    setBusy(row.id);
    try {
      toast.success(await checkNixasoftBeneficiary(row.id));
      loadList();
    } catch (err) {
      toast.error(errorMessage(err, "Could not do that"));
    } finally {
      setBusy(null);
    }
  };

  const checkStatus = async (payout) => {
    setChecking(payout.id);
    try {
      toast.info(await checkNixasoftPayout(payout.id));
    } catch (err) {
      toast.error(errorMessage(err, "Could not check the status"));
    } finally {
      setChecking(null);
      loadPayouts();
    }
  };

  return (
    <div className="space-y-5">
      {overview && !overview.setUp && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Nixasoft is not set up yet. Add the vendor and its credentials, then set <code>nixasoft.vendor.id</code> on the
          server. Nothing is sent to Nixasoft until then.
        </div>
      )}

      <div className="rounded-lg border border-gray-200 bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">Our balance at Nixasoft</h3>
          <button
            onClick={loadBalance}
            disabled={loadingBalance}
            className="flex items-center gap-1 rounded border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50 disabled:opacity-40"
          >
            <RefreshCw size={14} className={loadingBalance ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
        {balance && !balance.fetched ? (
          <p className="text-sm text-red-700">{balance.message}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {BALANCES.map((b) => (
              <div key={b.key} className="rounded-lg border border-gray-200 p-4">
                <p className="text-xs font-medium text-gray-600">{b.label}</p>
                <p className="mt-1 text-lg font-semibold text-gray-900">{balance ? money(balance[b.key]) : "..."}</p>
                {b.hint && <p className="mt-1 text-xs text-gray-500">{b.hint}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <span className="text-sm font-semibold text-gray-800">Payouts waiting for a result</span>
            <p className="mt-1 text-xs text-gray-600">
              These are checked automatically. "Check status" asks Nixasoft right away.
            </p>
          </div>
          <button
            onClick={loadPayouts}
            className="flex items-center gap-1 rounded border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Sent</th>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Paid to</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {payouts.content.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-500">
                  No Nixasoft payouts are waiting.
                </td>
              </tr>
            ) : (
              payouts.content.map((p) => (
                <tr key={p.id} className="border-t align-top">
                  <td className="px-4 py-3 text-gray-600">
                    {when(p.createdAt)}
                    <div className="font-mono text-xs text-gray-500">{p.reference}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-800">
                    {p.accountName || "(deleted)"}
                    <div className="text-xs text-gray-500">{p.accountType === "FRANCHISE" ? "Franchise" : "Merchant"}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {p.beneficiaryName}
                    <div className="text-xs text-gray-500">
                      {p.bankName} · <span className="font-mono">{p.accountNumber}</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">{money(p.amount)}</td>
                  <td className="max-w-xs px-4 py-3 text-xs text-gray-600">
                    {p.message}
                    <div>
                      <button
                        onClick={() => checkStatus(p)}
                        disabled={checking !== null}
                        className="mt-1 whitespace-nowrap rounded border border-blue-600 px-3 py-1 text-xs text-blue-700 hover:bg-blue-50 disabled:opacity-40"
                      >
                        {checking === p.id ? "Checking..." : "Check status"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        {payouts.totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-gray-600">
            <span>
              Page {payoutPage + 1} of {payouts.totalPages} · {payouts.totalElements} payout(s)
            </span>
            <div className="flex gap-2">
              <button onClick={() => setPayoutPage((n) => Math.max(0, n - 1))} disabled={payoutPage === 0} className="rounded border px-3 py-1 hover:bg-gray-50 disabled:opacity-40">
                Previous
              </button>
              <button onClick={() => setPayoutPage((n) => n + 1)} disabled={payoutPage + 1 >= payouts.totalPages} className="rounded border px-3 py-1 hover:bg-gray-50 disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-lg bg-white shadow-sm">
        <div className="border-b px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-gray-800">Bank accounts at Nixasoft</span>
            <button
              onClick={loadList}
              className="flex items-center gap-1 rounded border border-gray-300 px-3 py-1.5 text-xs text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
          {overview && (
            <p className="mt-1 text-xs text-gray-600">
              {overview.active} active · {overview.waiting} waiting · {overview.failed} refused
              {overview.banksWithoutContact > 0 &&
                ` · ${overview.banksWithoutContact} saved bank(s) not sent: the holder's email or mobile is missing`}
            </p>
          )}
          <div className="mt-3 flex gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => {
                  setFilter(f.key);
                  setPage(0);
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  filter === f.key ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Bank account</th>
              <th className="px-4 py-3">Holder contact</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Nixasoft says</th>
            </tr>
          </thead>
          <tbody>
            {rows.content.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-gray-500">
                  No bank accounts here yet.
                </td>
              </tr>
            ) : (
              rows.content.map((r) => (
                <tr key={r.id} className="border-t align-top">
                  <td className="px-4 py-3 text-gray-800">
                    {r.accountName || "(deleted)"}
                    <div className="text-xs text-gray-500">{r.accountType === "FRANCHISE" ? "Franchise" : "Merchant"}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {r.holderName}
                    <div className="text-xs text-gray-500">
                      {r.bankName} · <span className="font-mono">{r.accountNumber}</span> · {r.ifscCode}
                    </div>
                    <div className="font-mono text-xs text-gray-400">{r.beneCode}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    {r.mobileNumber}
                    <div>{r.email}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[r.status]?.style}`}>
                      {STATUS[r.status]?.label || r.status}
                    </span>
                    <div className="mt-1 text-xs text-gray-500">Updated: {when(r.updatedAt)}</div>
                    {r.nextCheckAt && <div className="text-xs text-gray-500">Next: {when(r.nextCheckAt)}</div>}
                    {r.status !== "ACTIVE" && r.status !== "SENDING" && (
                      <button
                        onClick={() => check(r)}
                        disabled={busy === r.id}
                        className="mt-2 whitespace-nowrap rounded border border-blue-600 px-3 py-1 text-xs text-blue-700 hover:bg-blue-50 disabled:opacity-40"
                      >
                        {r.status === "FAILED" ? "Send again" : "Check now"}
                      </button>
                    )}
                  </td>
                  <td className="max-w-xs px-4 py-3 text-xs text-gray-600">
                    {r.vendorStatus && <div className="font-medium text-gray-800">{r.vendorStatus}</div>}
                    {r.message}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-gray-600">
          <span>
            Page {rows.totalPages === 0 ? 0 : page + 1} of {rows.totalPages} · {rows.totalElements} account(s)
          </span>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="rounded border px-3 py-1 hover:bg-gray-50 disabled:opacity-40">
              Previous
            </button>
            <button onClick={() => setPage((p) => p + 1)} disabled={page + 1 >= rows.totalPages} className="rounded border px-3 py-1 hover:bg-gray-50 disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NixasoftTab;
