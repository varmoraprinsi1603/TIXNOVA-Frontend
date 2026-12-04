import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import { useEffect, useState } from "react";

import Login from "./Login";
import Dashboard from "./Dashboard";
import TicketMaster from "./TicketMaster";
import EscalatedTickets from "./EscalatedTickets";
import UserManagement from "./UserManagement";
import Reports from "./Reports";
import RolePermission from "./RolePermission";


function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("RoleID");
  localStorage.removeItem("RoleName");
  localStorage.removeItem("username");
  localStorage.removeItem("UserName");
  localStorage.removeItem("UserID");
}

function SessionHandler() {
  useEffect(() => {
    const originalFetch = window.fetch;

    const wrappedFetch = async (...args) => {
      const requestUrl =
        typeof args[0] === "string"
          ? args[0]
          : args[0]?.url || "";

      try {
        const response = await originalFetch(...args);

        const isApiRequest =
          requestUrl.startsWith(
            "https://localhost:44319/api/"
          );

        const isLoginRequest =
          requestUrl.includes("/UserMaster/Login");

        if (
          response.status === 401 &&
          isApiRequest &&
          !isLoginRequest
        ) {
          clearSession();

          window.location.replace("/login");

          throw new Error("SESSION_EXPIRED");
        }

        return response;
      } catch (error) {
        throw error;
      }
    };

    window.fetch = wrappedFetch;

    return () => {
      if (window.fetch === wrappedFetch) {
        window.fetch = originalFetch;
      }
    };
  }, []);

  return null;
}

function ProtectedRoute({
  children,
  requiredPermission,
  requiredAnyPermissions,
}) {  const token = localStorage.getItem("token");
  const role = (
    localStorage.getItem("RoleName") || ""
  ).trim().toLowerCase();

  const isAdmin = role === "admin";

  const [permissionStatus, setPermissionStatus] = useState(
  isAdmin || (!requiredPermission && !requiredAnyPermissions)
    ? "allowed"
    : "loading"
);

  useEffect(() => {
    if (!token) return;

    if (
  isAdmin ||
  (!requiredPermission && !requiredAnyPermissions)
) {
  setPermissionStatus("allowed");
  return;
}
    let cancelled = false;

    const checkPermission = async () => {
      setPermissionStatus("loading");

      try {
        const response = await fetch(
          "https://localhost:44319/api/UserMaster/GetMyPermissions",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to verify permissions.");
        }

        const result = await response.json();

        if (result?.Status === 0) {
          throw new Error("Unable to verify permissions.");
        }

        const permissions =
          result?.Data ?? result?.data ?? [];

        const hasPermission =
  Array.isArray(permissions) &&
  permissions.some((permission) => {
    const key =
      permission.permissionKey ??
      permission.PermissionKey;

    const allowed =
      permission.isAllowed ??
      permission.IsAllowed;

    const isAllowed =
      allowed === true || allowed === 1;

    if (requiredAnyPermissions) {
      return (
        requiredAnyPermissions.includes(key) &&
        isAllowed
      );
    }

    return (
      key === requiredPermission &&
      isAllowed
    );
  });
        if (!cancelled) {
          setPermissionStatus(
            hasPermission ? "allowed" : "denied"
          );
        }
      } catch (error) {
        console.error("Route Permission Error:", error);

        if (!cancelled) {
          setPermissionStatus("denied");
        }
      }
    };

    checkPermission();

    return () => {
      cancelled = true;
    };
  }, [
  token,
  isAdmin,
  requiredPermission,
  requiredAnyPermissions,
]);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (permissionStatus === "loading") {
    return (
      <div className="flex min-h-[calc(100vh-80px)] w-full items-center justify-center bg-[#f6f5f8] p-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-[#e3dfe8] bg-white px-5 py-3.5 text-[12px] font-medium text-slate-600 shadow-2xs">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#ded8e6] border-t-[#483f52]" />
          <span>Checking permissions...</span>
        </div>
      </div>
    );
  }

 if (permissionStatus === "denied") {
    return (
      <div className="flex min-h-[calc(100vh-80px)] w-full items-center justify-center bg-[#f6f5f8] p-4 sm:p-6">
        <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#e3dfe8] bg-white shadow-[0_14px_34px_-12px_rgba(72,63,82,0.16)]">
          {/* Top Accent Strip */}
          <div className="h-2 w-full bg-gradient-to-r from-[#483f52] via-[#6e5f7d] to-[#9d859c]" />

          <div className="px-7 pt-7 pb-7 text-center">
            {/* Top Pill */}
            <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#e3dfe8] bg-[#faf9fc] px-3 py-1 text-[10px] font-bold tracking-wider text-[#5c5266] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              Access Restricted
            </div>

            {/* Layered Lock Icon */}
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#ded8e6] bg-[#f4f1f7] shadow-inner">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#483f52] text-white shadow-sm">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
            </div>

            {/* Heading */}
            <h3 className="text-[19px] font-bold tracking-tight text-slate-800">
              You don't have access to this module
            </h3>

            {/* Subtext */}
            <p className="mt-2 text-[12px] leading-relaxed text-slate-500">
              You do not have permission to access this module. Please contact your
              system administrator.
            </p>

            {/* Subtle Info Strip */}
            <div className="mt-5 rounded-2xl border border-[#ece7f1] bg-[#faf9fc] px-4 py-3 text-left">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#5c5266]">
                  Permission Status
                </span>
                <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                  Restricted
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.history.back()}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-[#e3dfe8] bg-white px-4 text-[12px] font-semibold text-slate-700 transition hover:bg-[#faf9fc] cursor-pointer"
              >
                Go Back
              </button>

            </div>
          </div>
        </div>
      </div>
    );
  }
  return children;
}

function App() {

  return (

    <BrowserRouter>
            <SessionHandler />
      <Routes>

        {/* ================= LOGIN ================= */}

        <Route
          path="/login"
          element={<Login />}
        />


        {/* ================= HOME / ERP SHELL ================= */}

        <Route
          path="/Dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        >

          {/* Ticket Master */}

          <Route
          path="tickets"
          element={
            <ProtectedRoute requiredPermission="Ticket.View">
              <TicketMaster />
            </ProtectedRoute>
          }
        />
           
          {/* Escalated Tickets */}

          <Route
          path="escalated-tickets"
          element={
            <ProtectedRoute requiredPermission="EscalatedTickets.View">
             <EscalatedTickets />
            </ProtectedRoute>
          }
        />
          {/* User Management */}

          <Route
  path="users"
  element={
    <ProtectedRoute
      requiredAnyPermissions={[
        "User.View",
        "User.Create",
        "User.Edit",
        "User.Deactivate",
        "User.ManagePermissions",
      ]}
    >
      <UserManagement />
    </ProtectedRoute>
  }
/>

          {/* Role & Permission */}

          <Route
          path="role-permissions"
          element={
            <ProtectedRoute>
             <RolePermission />
            </ProtectedRoute>
          }
        />
          
          {/* Reports */}

          <Route
          path="reports"
          element={
            <ProtectedRoute requiredPermission="Report.View">
             <Reports />
            </ProtectedRoute>
          }
        />
         
           {/* Ticket Summary */}
          <Route
          path="reports/ticket-summary"
          element={
            <ProtectedRoute requiredPermission="Report.View">
             <Reports />
            </ProtectedRoute>
          }
       />

           {/* Ticket Performance */}
          <Route
          path="reports/ticket-performance"
          element={
           <ProtectedRoute requiredPermission="Report.View">
            <Reports />
           </ProtectedRoute>
          }
        />
        </Route>

        {/* App open hote hi LOGIN */}

        <Route
          path="*"
          element={
            <Navigate
              to="/login"
              replace
            />
          }
        />

      </Routes>

    </BrowserRouter>

  );
  
}


export default App;