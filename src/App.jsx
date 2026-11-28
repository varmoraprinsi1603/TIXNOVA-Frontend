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
    return <div className="p-6">Checking permissions...</div>;
  }

  if (permissionStatus === "denied") {
    return (
      <div className="p-6">
        You do not have permission to access this module.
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