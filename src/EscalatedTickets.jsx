import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock3,
  RefreshCw,
  Ticket,
  UserRound,
  ShieldAlert,
  Search,
  CircleCheck,
} from "lucide-react";

const API_BASE_URL = "https://localhost:44319/api/Ticket";

function getValue(obj, ...keys) {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null) {
      return obj[key];
    }
  }
  return "";
}

function formatDateTime(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function EscalatedTickets() {
  const [permissions, setPermissions] = useState([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);

  const role = (
    localStorage.getItem("RoleName") || ""
  ).trim().toLowerCase();

  const isAdmin = role === "admin";

  const canViewEscalatedTickets =
    isAdmin ||
    permissions.some(
      (permission) =>
        (permission.permissionKey ?? permission.PermissionKey) ===
          "EscalatedTickets.View" &&
        (permission.isAllowed ?? permission.IsAllowed) === true
    );

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchText, setSearchText] = useState("");

  const loadMyPermissions = useCallback(async () => {
    setPermissionsLoading(true);

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "https://localhost:44319/api/UserMaster/GetMyPermissions",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || result?.Status === 0) {
        throw new Error(
          result?.Message || "Unable to load permissions."
        );
      }

      const data = result?.Data ?? result?.data ?? [];
      setPermissions(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Permission Loading Error:", err);
      setPermissions([]);
    } finally {
      setPermissionsLoading(false);
    }
  }, []);

  const loadEscalatedTickets = useCallback(async () => {
    if (!canViewEscalatedTickets) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/GetEscalatedTickets`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || result?.Status === 0) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to load escalated tickets."
        );
      }

      const data = result?.Data ?? result?.data ?? [];
      setTickets(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Escalated Tickets Error:", err);
      setError(err.message || "Unable to load tickets.");
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [canViewEscalatedTickets]);

  useEffect(() => {
    loadMyPermissions();
  }, [loadMyPermissions]);

  useEffect(() => {
    if (permissionsLoading) return;

    if (!canViewEscalatedTickets) {
      setLoading(false);
      setTickets([]);
      return;
    }

    loadEscalatedTickets();
  }, [
    permissionsLoading,
    canViewEscalatedTickets,
    loadEscalatedTickets,
  ]);

  const filteredTickets = tickets.filter((ticket) => {
    const search = searchText.toLowerCase();

    return [
      getValue(ticket, "TicketNo", "ticketNo"),
      getValue(ticket, "Title", "title"),
      getValue(ticket, "Priority", "priority"),
      getValue(ticket, "Status", "status"),
      getValue(ticket, "AssignedToName", "assignedToName"),
    ].some((value) =>
      String(value).toLowerCase().includes(search)
    );
  });

  const highCriticalCount = tickets.filter((ticket) =>
    ["high", "critical"].includes(
      String(getValue(ticket, "Priority", "priority")).toLowerCase()
    )
  ).length;

  if (permissionsLoading) {
    return (
      <div className="p-5 text-center text-sm text-slate-500">
        Checking permissions...
      </div>
    );
  }

  if (!canViewEscalatedTickets) {
    return (
      <div className="rounded-xl border border-[#e3dfe8] bg-white p-6 text-center shadow-2xs">
        <ShieldAlert className="mx-auto mb-2 text-[#9d859c]" size={28} />
        <h2 className="text-base font-semibold text-slate-800">
          Access Denied
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          You are not authorized to view escalated tickets.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-full space-y-4 bg-[#f6f5f8] p-3 sm:p-4 text-slate-800">

      {/* PAGE HEADER */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-800">
            Escalated Tickets
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Monitor overdue tickets and SLA breaches.
          </p>
        </div>

        <button
          type="button"
          onClick={loadEscalatedTickets}
          disabled={loading}
          className="inline-flex h-8 items-center justify-center gap-2 self-start rounded-lg border border-[#e3dfe8] bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-[#faf9fc] hover:border-[#9d859c] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin text-[#483f52]" : "text-[#483f52]"}
          />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS — DASHBOARD CARD DESIGN */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

        {/* CARD 1: TOTAL ESCALATED */}
        <div className="flex items-stretch overflow-hidden rounded-xl border border-[#dce3ed] bg-[#f4f7fb] shadow-2xs">
          <div className="w-1.5 shrink-0 bg-[#7c96b8]" />
          <div className="flex flex-1 items-center gap-3.5 px-3.5 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/80 text-[#5b7699] border border-[#dce3ed]">
              <Ticket size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#5b7699]">
                Total Escalated
              </p>
              <h2 className="mt-0.5 text-2xl font-bold leading-tight text-slate-900">
                {loading ? "—" : tickets.length}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Tickets exceeding SLA
              </p>
            </div>
          </div>
        </div>

        {/* CARD 2: HIGH / CRITICAL */}
        <div className="flex items-stretch overflow-hidden rounded-xl border border-[#ebd7de] bg-[#fcf4f7] shadow-2xs">
          <div className="w-1.5 shrink-0 bg-[#c97a96]" />
          <div className="flex flex-1 items-center gap-3.5 px-3.5 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/80 text-[#b05b7a] border border-[#ebd7de]">
              <ShieldAlert size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#b05b7a]">
                High / Critical
              </p>
              <h2 className="mt-0.5 text-2xl font-bold leading-tight text-slate-900">
                {loading ? "—" : highCriticalCount}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Requires attention
              </p>
            </div>
          </div>
        </div>

        {/* CARD 3: CURRENT STATUS */}
        <div
          className={`flex items-stretch overflow-hidden rounded-xl border shadow-2xs sm:col-span-2 xl:col-span-1 ${
            tickets.length
              ? "border-[#efe2c6] bg-[#fdf9ef]"
              : "border-[#d4e4d7] bg-[#f2f8f3]"
          }`}
        >
          <div
            className={`w-1.5 shrink-0 ${
              tickets.length ? "bg-[#e3b352]" : "bg-[#7ba384]"
            }`}
          />
          <div className="flex flex-1 items-center gap-3.5 px-3.5 py-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/80 border ${
                tickets.length
                  ? "text-[#b8841e] border-[#efe2c6]"
                  : "text-[#588262] border-[#d4e4d7]"
              }`}
            >
              {tickets.length ? (
                <Clock3 size={17} />
              ) : (
                <CircleCheck size={17} />
              )}
            </div>
            <div className="min-w-0">
              <p
                className={`text-[10.5px] font-semibold uppercase tracking-wide ${
                  tickets.length ? "text-[#b8841e]" : "text-[#588262]"
                }`}
              >
                Current Status
              </p>
              <h2 className="mt-0.5 text-base font-bold leading-tight text-slate-900">
                {loading
                  ? "Loading..."
                  : tickets.length
                  ? "Action Required"
                  : "All Clear"}
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {tickets.length
                  ? "Review overdue tickets"
                  : "No overdue tickets found"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* TICKET TABLE */}
      <div className="overflow-hidden rounded-xl border border-[#e3dfe8] bg-white shadow-2xs">

        <div className="flex flex-col gap-3 border-b border-[#e3dfe8] px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-800">
              Overdue Ticket List
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tickets with an exceeded SLA deadline
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search tickets..."
              className="h-8 w-full rounded-lg border border-slate-200 bg-[#faf9fc] pl-8 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#9d859c] focus:bg-white focus:ring-2 focus:ring-[#f4f1f7]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-[#e3dfe8] bg-[#faf9fc] px-3 py-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9d859c]" />
            SLA Breached
          </div>
          <span className="text-xs text-slate-500">
            {loading ? "Loading..." : `${filteredTickets.length} tickets`}
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-10">
            <RefreshCw
              className="mb-2 animate-spin text-[#9d859c]"
              size={20}
            />
            <p className="text-xs text-slate-500">
              Loading escalated tickets...
            </p>
          </div>
        ) : error ? (
          <div className="p-3">
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <p className="font-semibold">Unable to load tickets</p>
              <p className="mt-1">{error}</p>
              <button
                type="button"
                onClick={loadEscalatedTickets}
                className="mt-2 font-semibold underline underline-offset-2 cursor-pointer"
              >
                Try again
              </button>
            </div>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-[#f4f1f7] text-[#483f52]">
              <Ticket size={20} />
            </div>
            <h3 className="text-sm font-medium text-slate-700">
              {tickets.length
                ? "No matching tickets"
                : "No escalated tickets"}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {tickets.length
                ? "Try another ticket number, title, priority or assignee."
                : "There are currently no overdue unresolved tickets."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] border-collapse text-left">
              <thead>
                <tr className="bg-[#faf9fc] text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-2.5">Ticket</th>
                  <th className="px-3 py-2.5">Title</th>
                  <th className="px-3 py-2.5">Priority</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Assigned To</th>
                  <th className="px-3 py-2.5">SLA Due Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#ede9f2]">
                {filteredTickets.map((ticket, index) => {
                  const ticketID = getValue(
                    ticket,
                    "TicketID",
                    "ticketID"
                  );
                  const ticketNo = getValue(
                    ticket,
                    "TicketNo",
                    "ticketNo"
                  );
                  const title = getValue(ticket, "Title", "title");
                  const priority = getValue(
                    ticket,
                    "Priority",
                    "priority"
                  );
                  const status = getValue(
                    ticket,
                    "Status",
                    "status"
                  );
                  const assignedTo = getValue(
                    ticket,
                    "AssignedToName",
                    "assignedToName"
                  );
                  const dueDate = getValue(
                    ticket,
                    "SLADueDate",
                    "slaDueDate"
                  );

                  const priorityText = String(priority || "");
                  const normalizedPriority = priorityText.toLowerCase();

                  const priorityClass =
                    normalizedPriority === "critical"
                      ? "bg-rose-50 text-rose-700 border border-rose-200"
                      : normalizedPriority === "high"
                      ? "bg-orange-50 text-orange-700 border border-orange-200"
                      : normalizedPriority === "medium"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : "bg-[#f4f1f7] text-[#5c5266] border border-[#ded8e6]";

                  const normalizedStatus = String(status || "").toLowerCase();

                  const statusClass =
                    normalizedStatus === "open"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : normalizedStatus === "in progress"
                      ? "bg-sky-50 text-sky-700 border border-sky-200"
                      : normalizedStatus === "pending"
                      ? "bg-[#f4f1f7] text-[#483f52] border border-[#ded8e6]"
                      : "bg-slate-100 text-slate-600 border border-slate-200";

                  return (
                    <tr
                      key={ticketID || `${ticketNo}-${index}`}
                      className="transition hover:bg-[#fcfbfe]"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span className="text-xs font-semibold text-[#483f52]">
                          {ticketNo || ticketID || "Ticket"}
                        </span>
                      </td>

                      <td className="max-w-[250px] px-3 py-2.5">
                        <p className="truncate text-xs font-medium text-slate-700">
                          {title || "Ticket Issue"}
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-3 py-2.5">
                        {priority ? (
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${priorityClass}`}
                          >
                            {priorityText}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass}`}
                        >
                          {status || "-"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f4f1f7] text-[#483f52]">
                            <UserRound size={14} />
                          </div>
                          <span className="text-xs font-medium text-slate-700">
                            {assignedTo || "Unassigned"}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <Clock3 size={13} className="text-[#9d859c]" />
                          {formatDateTime(dueDate)}
                        </div>
                        <span className="mt-0.5 block text-[11px] text-slate-400">
                          Deadline exceeded
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-[#e3dfe8] bg-[#faf9fc] px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing {loading ? 0 : filteredTickets.length} of{" "}
            {loading ? 0 : tickets.length} tickets
          </p>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <AlertTriangle size={12} className="text-[#9d859c]" />
            Overdue tickets require follow-up
          </p>
        </div>
      </div>
    </div>
  );
}

export default EscalatedTickets;