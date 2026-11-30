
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
      <div className="rounded-lg border border-slate-200 bg-white p-6 text-center">
        <ShieldAlert className="mx-auto mb-2 text-slate-400" size={28} />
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
    <div className="min-h-full space-y-4 bg-slate-50/50 p-3 sm:p-4">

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
          className="inline-flex h-8 items-center justify-center gap-2 self-start rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={14}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Total Escalated
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-slate-800">
                {loading ? "—" : tickets.length}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Tickets exceeding SLA
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-600">
              <Ticket size={18} />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                High / Critical
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-slate-800">
                {loading ? "—" : highCriticalCount}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Requires attention
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-600">
              <ShieldAlert size={18} />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-3 sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Current Status
              </p>
              <h2 className="mt-1 text-base font-semibold text-slate-800">
                {loading
                  ? "Loading..."
                  : tickets.length
                  ? "Action Required"
                  : "All Clear"}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {tickets.length
                  ? "Review overdue tickets"
                  : "No overdue tickets found"}
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-600">
              {tickets.length ? (
                <Clock3 size={18} />
              ) : (
                <CircleCheck size={18} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TICKET TABLE */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">

        <div className="flex flex-col gap-3 border-b border-slate-200 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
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
              className="h-8 w-full rounded-md border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
            SLA Breached
          </div>
          <span className="text-xs text-slate-500">
            {loading ? "Loading..." : `${filteredTickets.length} tickets`}
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-10">
            <RefreshCw
              className="mb-2 animate-spin text-slate-400"
              size={20}
            />
            <p className="text-xs text-slate-500">
              Loading escalated tickets...
            </p>
          </div>
        ) : error ? (
          <div className="p-3">
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <p className="font-semibold">Unable to load tickets</p>
              <p className="mt-1">{error}</p>
              <button
                type="button"
                onClick={loadEscalatedTickets}
                className="mt-2 font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-slate-400">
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
                <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-3 py-2.5">Ticket</th>
                  <th className="px-3 py-2.5">Title</th>
                  <th className="px-3 py-2.5">Priority</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Assigned To</th>
                  <th className="px-3 py-2.5">SLA Due Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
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
                      ? "bg-red-50 text-red-700"
                      : normalizedPriority === "high"
                      ? "bg-orange-50 text-orange-700"
                      : normalizedPriority === "medium"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-slate-100 text-slate-600";

                  const normalizedStatus = String(status || "").toLowerCase();

                  const statusClass =
                    normalizedStatus === "open"
                      ? "bg-blue-50 text-blue-700"
                      : normalizedStatus === "in progress"
                      ? "bg-amber-50 text-amber-700"
                      : normalizedStatus === "pending"
                      ? "bg-violet-50 text-violet-700"
                      : "bg-slate-100 text-slate-600";

                  return (
                    <tr
                      key={ticketID || `${ticketNo}-${index}`}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span className="text-xs font-semibold text-blue-700">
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
                            className={`inline-flex rounded px-2 py-1 text-[11px] font-medium ${priorityClass}`}
                          >
                            {priorityText}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-2.5">
                        <span
                          className={`inline-flex rounded px-2 py-1 text-[11px] font-medium ${statusClass}`}
                        >
                          {status || "-"}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            <UserRound size={14} />
                          </div>
                          <span className="text-xs font-medium text-slate-700">
                            {assignedTo || "Unassigned"}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <Clock3 size={13} className="text-slate-400" />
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

        <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50/50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-500">
            Showing {loading ? 0 : filteredTickets.length} of{" "}
            {loading ? 0 : tickets.length} tickets
          </p>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <AlertTriangle size={12} className="text-slate-400" />
            Overdue tickets require follow-up
          </p>
        </div>
      </div>
    </div>
  );
}

export default EscalatedTickets;
