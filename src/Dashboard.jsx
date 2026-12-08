import { useEffect, useState } from "react";
import {
  Ticket,
  Clock3,
  LoaderCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowUpRight,
  Users,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  FileBarChart2,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  ClipboardList,
  Hourglass,
  Cog,
  BadgeCheck,
  FolderCheck,
  Siren,
  X,
  Bell,
} from "lucide-react";

import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

import TicketStatusChart from "./components/TicketStatusChart";
import SLAChart from "./components/SLAChart";

function Dashboard() {

  // =====================================================
  // SIDEBAR STATE
  // =====================================================

  const [collapsed, setCollapsed] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(true);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const username =
  localStorage.getItem("UserName") ||
  localStorage.getItem("username") ||
  "User";

  const roleName = localStorage.getItem("RoleName") || "User";

    const normalizedRole = roleName
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  const [canViewEscalatedTickets, setCanViewEscalatedTickets] =
  useState(normalizedRole === "admin");

  const [canAccessUserManagement, setCanAccessUserManagement] =
  useState(normalizedRole === "admin");

  const [ticketMenuOpen, setTicketMenuOpen] = useState(true);


  // =====================================================
  // CHECK CURRENT PAG
  // =====================================================

  const isDashboardPage =
    location.pathname === "/Dashboard" ||
    location.pathname === "/Dashboard/";

  // =====================================================
  // ORIGINAL DASHBOARD CODE - SAME
  // =====================================================

  const [dashboard, setDashboard] = useState({
    totalTickets: 0,
    openTickets: 0,
    inProgressTickets: 0,
    resolvedTickets: 0,
    closedTickets: 0,
    highCriticalTickets: 0,
    slaComplianceTickets: 0,
    slaBreachedTickets: 0,
  });

  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);

  useEffect(() => {
  loadDashboard();
  loadUnreadCount();

  const interval = setInterval(() => {
    loadUnreadCount();
  }, 30000);

  return () => clearInterval(interval);
}, []);

  const loadDashboard = async () => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(
        "https://localhost:44319/api/Dashboard/GetDashboard",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Dashboard API failed");
      }

      const result = await response.json();

      console.log("Dashboard Response:", result);

      if (result.data) {
        setDashboard({
          totalTickets: result.data.totalTickets ?? 0,
          openTickets: result.data.openTickets ?? 0,
          inProgressTickets: result.data.inProgressTickets ?? 0,
          resolvedTickets: result.data.resolvedTickets ?? 0,
          closedTickets: result.data.closedTickets ?? 0,
          highCriticalTickets: result.data.highCriticalTickets ?? 0,
          slaComplianceTickets: result.data.slaComplianceTickets ?? 0,
          slaBreachedTickets: result.data.slaBreachedTickets ?? 0,
        });
      }
    } catch (error) {
      console.error("Dashboard Error:", error);
    } finally {
      setLoading(false);
    }
  };


useEffect(() => {
  const loadMyPermissions = async () => {
    if (normalizedRole === "admin") {
      setCanViewEscalatedTickets(true);
      setCanAccessUserManagement(true);
      return;
    }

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

      if (!response.ok) {
        setCanViewEscalatedTickets(false);
        setCanAccessUserManagement(false);
        return;
      }

      const result = await response.json();
      const permissions = result.data ?? result.Data ?? [];

      const isAllowed = (permission) =>
        permission?.IsAllowed === true ||
        permission?.isAllowed === true ||
        permission?.IsAllowed === 1 ||
        permission?.isAllowed === 1;

      const escalatedPermission = permissions.find(
        (p) =>
          (p.PermissionKey ?? p.permissionKey) ===
          "EscalatedTickets.View"
      );

      setCanViewEscalatedTickets(
        isAllowed(escalatedPermission)
      );

      const userManagementPermissions = [
        "User.View",
        "User.Create",
        "User.Edit",
        "User.Deactivate",
        "User.ManagePermissions",
      ];

      const hasUserManagementAccess = permissions.some(
        (p) =>
          userManagementPermissions.includes(
            p.PermissionKey ?? p.permissionKey
          ) && isAllowed(p)
      );

      setCanAccessUserManagement(hasUserManagementAccess);

    } catch (error) {
      console.error("Permission loading error:", error);
      setCanViewEscalatedTickets(false);
      setCanAccessUserManagement(false);
    }
  };

  loadMyPermissions();
}, [normalizedRole]);


const loadUnreadCount = async () => {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      "https://localhost:44319/api/Notification/GetUnreadCount",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) return;

    const result = await response.json();

    setUnreadCount(result.unreadCount ?? result.UnreadCount ?? 0);
  } catch (error) {
    console.error("Notification Count Error:", error);
  }
};


const loadNotifications = async () => {
  try {
    setNotificationLoading(true);

    const token = localStorage.getItem("token");

    const response = await fetch(
      "https://localhost:44319/api/Notification/GetNotifications",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Notifications API failed");
    }

    const result = await response.json();

    setNotifications(Array.isArray(result) ? result : []);
  } catch (error) {
    console.error("Notifications Loading Error:", error);
  } finally {
    setNotificationLoading(false);
  }
};


const markAllNotificationsAsRead = async () => {
  try {
    const token = localStorage.getItem("token");

    const response = await fetch(
      "https://localhost:44319/api/Notification/MarkAllAsRead",
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Unable to mark notifications as read");
    }

    setNotifications((previous) =>
      previous.map((item) => ({
        ...item,
        isRead: true,
        IsRead: true,
      }))
    );

    setUnreadCount(0);

  } catch (error) {
    console.error("Mark All Read Error:", error);
  }
};
  // =====================================================
  // WORK MONITORING THEME CARDS
  // =====================================================

  const totalBase = dashboard.totalTickets || 0;

  const getPct = (val) =>
    totalBase > 0 ? `${Math.round((val / totalBase) * 100)}%` : "0%";

  const cards = [
    {
      title: "TOTAL TICKETS",
      value: dashboard.totalTickets,
      icon: Ticket,
      rightIcon: ClipboardList,
      description: totalBase > 0 ? "100% of total" : "All service tickets",
      panelBg: "bg-[#6c7893] text-white",
      valueColor: "text-[#2c3342]",
      subColor: "text-[#5b657c]",
      borderColor: "border-[#cbd1de] hover:border-[#6c7893]",
      clickable: true,
    },
    {
      title: "OPEN",
      value: dashboard.openTickets,
      icon: Clock3,
      rightIcon: Hourglass,
      description: `${getPct(dashboard.openTickets)} waiting`,
      panelBg: "bg-[#c99624] text-white",
      valueColor: "text-[#2c3342]",
      subColor: "text-[#9a7014]",
      borderColor: "border-[#e5d3a4] hover:border-[#c99624]",
    },
    {
      title: "IN PROGRESS",
      value: dashboard.inProgressTickets,
      icon: LoaderCircle,
      rightIcon: Cog,
      description: `${getPct(dashboard.inProgressTickets)} active`,
      panelBg: "bg-[#5d8cae] text-white",
      valueColor: "text-[#2c3342]",
      subColor: "text-[#426a87]",
      borderColor: "border-[#c4d7e6] hover:border-[#5d8cae]",
    },
    {
      title: "RESOLVED",
      value: dashboard.resolvedTickets,
      icon: CheckCircle2,
      rightIcon: BadgeCheck,
      description: `${getPct(dashboard.resolvedTickets)} completed`,
      panelBg: "bg-[#537d65] text-white",
      valueColor: "text-[#2c3342]",
      subColor: "text-[#3d5f4b]",
      borderColor: "border-[#c1d6ca] hover:border-[#537d65]",
    },
    {
      title: "CLOSED",
      value: dashboard.closedTickets,
      icon: XCircle,
      rightIcon: FolderCheck,
      description: `${getPct(dashboard.closedTickets)} archived`,
      panelBg: "bg-[#826fa1] text-white",
      valueColor: "text-[#2c3342]",
      subColor: "text-[#63527e]",
      borderColor: "border-[#d3c9e3] hover:border-[#826fa1]",
    },
    {
      title: "HIGH / CRITICAL",
      value: dashboard.highCriticalTickets,
      icon: AlertTriangle,
      rightIcon: Siren,
      description: `${getPct(dashboard.highCriticalTickets)} urgent`,
      panelBg: "bg-[#b91c1c] text-white",
      valueColor: "text-[#2c3342]",
      subColor: "text-[#924359]",
      borderColor: "border-[#e3c2cc] hover:border-[#b85d77]",
    },
  ];

  // =====================================================
  // SIDEBAR MENU STYLE (MATCHING SOFT SLATE-MAUVE THEME)
  // =====================================================

  const menuClass = ({ isActive }) =>
    `w-full flex items-center gap-3 h-[43px] px-3 rounded-lg text-[13px] font-medium transition ${
      isActive
        ? "bg-[#9d859c] text-white shadow-[0_5px_14px_rgba(157,133,156,0.28)]"
        : "text-[#d5ced9] hover:bg-[#5c5266] hover:text-white"
    }`;

  // =====================================================
  // LOGOUT
  // =====================================================

  const handleLogout = () => {
    setLogoutModalOpen(true);
  };

  const confirmLogoutAction = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("RoleID");
    localStorage.removeItem("RoleName");
    localStorage.removeItem("username");
    localStorage.removeItem("UserName");
    localStorage.removeItem("UserID");

    setLogoutModalOpen(false);

    navigate("/login", {
      replace: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#f6f5f8] text-[#3b4252]">

      {/* =====================================================
          LEFT SIDEBAR
      ====================================================== */}

      <aside
        className={`fixed left-0 top-0 bottom-0 z-40 bg-[#162a45] border-r border-[#5c5266] transition-all duration-300 ${
          collapsed ? "w-[76px]" : "w-[235px]"
        }`}
      >


{/* ================= LOGO ================= */}

<div className="h-[75px] flex items-center border-b border-[#5c5266] overflow-hidden">

  <button
    type="button"
    onClick={() => navigate("/Dashboard")}
    className="w-full h-full flex items-center justify-center cursor-pointer"
  >
    <img
  src="/tixnova-logo.svg"
  alt="Company Logo"
  className={`${
    collapsed
      ? "w-80 h-20 object-contain object-center"
      : "w-80 h-12 object-contain object-center"
  }`}
/>
  </button>

</div>
        {/* ================= COLLAPSE BUTTON ================= */}

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-[82px] w-7 h-7 rounded-md bg-white border border-[#dfd9e6] shadow-sm flex items-center justify-center text-[#6c6278] hover:text-[#9d859c] transition"
        >

          {collapsed ? (
            <PanelLeftOpen size={15} />
          ) : (
            <PanelLeftClose size={15} />
          )}

        </button>

        {/* ================= MENU ================= */}

        <div className="px-3 py-6">

          {!collapsed && (
            <div className="px-2 mb-3 text-[10px] uppercase tracking-[1.4px] text-[#b4abc0]">
              Operations
            </div>
          )}        
{/* Ticket Master Menu */}

<div>
  <button
    type="button"
    onClick={() => {
      if (collapsed) {
        navigate("/Dashboard/tickets");
      } else {
        setTicketMenuOpen(!ticketMenuOpen);
      }
    }}
    className="w-full flex items-center gap-3 h-[43px] px-3 rounded-lg text-[13px] font-medium text-[#d5ced9] hover:bg-[#5c5266] hover:text-white transition"
  >
    <Ticket size={18} />

    {!collapsed && (
      <>
        <span className="flex-1 text-left">Ticket</span>

        {ticketMenuOpen ? (
          <ChevronDown size={15} />
        ) : (
          <ChevronRight size={15} />
        )}
      </>
    )}
  </button>

  {!collapsed && ticketMenuOpen && (
    <div className="ml-4 mt-1 pl-3 border-l border-[#695e75] space-y-1">
      <NavLink
        to="/Dashboard/tickets"
        end
        className={({ isActive }) =>
          `w-full flex items-center h-[36px] px-3 rounded-md text-[12px] transition ${
            isActive
              ? "bg-[#9d859c] text-white"
              : "text-[#c4bccd] hover:bg-[#5c5266] hover:text-white"
          }`
        }
      > 
        Ticket Master
      </NavLink>

      {canViewEscalatedTickets && (
        <NavLink
          to="/Dashboard/escalated-tickets"
          className={({ isActive }) =>
            `w-full flex items-center h-[36px] px-3 rounded-md text-[12px] transition ${
              isActive
                ? "bg-[#9d859c] text-white"
                : "text-[#c4bccd] hover:bg-[#5c5266] hover:text-white"
            }`
          }
        >
          Escalated Tickets
        </NavLink>
      )}
    </div>
  )}
</div>
         {/* User Management - Permission Based */}

{canAccessUserManagement && (
  <NavLink
    to="/Dashboard/users"
    className={({ isActive }) =>
      `${menuClass({ isActive })} mt-2`
    }
  >
    <Users size={18} />

    {!collapsed && (
      <span>User Management</span>
    )}
  </NavLink>
)}
</div>
{/* Role & Permission - All Users */}

<NavLink
  to="/Dashboard/role-permissions"
  className={({ isActive }) =>
    `${menuClass({ isActive })} mt-2`
  }
>
  <ShieldCheck size={18} />

  {!collapsed && (
    <span>Role & Permission</span>
  )}
</NavLink>

{/* Reports */}

<div className="mt-2">

  {/* Reports Main Button */}
  <button
    type="button"
    onClick={() => setReportsOpen(!reportsOpen)}
    className="w-full flex items-center gap-3 h-[43px] px-3 rounded-lg text-[13px] font-medium text-[#d5ced9] hover:bg-[#5c5266] hover:text-white transition"
  >

    <FileBarChart2 size={18} />

    {!collapsed && (
      <>
        <span className="flex-1 text-left">
          Reports
        </span>

        {reportsOpen ? (
          <ChevronDown size={15} />
        ) : (
          <ChevronRight size={15} />
        )}
      </>
    )}

  </button>

  {/* Report Sub Items */}
  {!collapsed && reportsOpen && (
    <div className="ml-4 mt-1 pl-3 border-l border-[#695e75] space-y-1">

      <NavLink
        to="/Dashboard/reports/ticket-summary"
        className={({ isActive }) =>
          `w-full flex items-center h-[36px] px-3 rounded-md text-[12px] transition ${
            isActive
              ? "bg-[#9d859c] text-white"
              : "text-[#c4bccd] hover:bg-[#5c5266] hover:text-white"
          }`
        }
      >
        <span>Ticket Summary</span>
      </NavLink>

      <NavLink
        to="/Dashboard/reports/ticket-performance"
        className={({ isActive }) =>
          `w-full flex items-center h-[36px] px-3 rounded-md text-[12px] transition ${
            isActive
              ? "bg-[#9d859c] text-white"
              : "text-[#c4bccd] hover:bg-[#5c5266] hover:text-white"
          }`
        }
      >
        <span>Ticket Performance</span>
      </NavLink>

    </div>
  )}

</div>

        {/* ================= USER AREA ================= */}

        <div className="absolute bottom-0 left-0 right-0 border-t border-[#5c5266] p-3">

          <div
            className={`flex items-center ${
              collapsed ? "justify-center" : "gap-3"
            }`}
          >

            <div className="w-9 h-9 shrink-0 rounded-full bg-[#9d859c] text-white flex items-center justify-center text-[13px] font-semibold">
              {username.charAt(0).toUpperCase()}
            </div>

            {!collapsed && (

              <div className="min-w-0">

                <div className="text-white text-[13px] font-medium truncate">
                  {username}
                </div>

                <div className="text-[#b8b0c2] text-[11px] truncate">
                  {roleName}
                </div>

              </div>

            )}

            {!collapsed && (

              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center text-[#b8b0c2] hover:bg-[#5c5266] hover:text-white transition cursor-pointer"
              >

                <LogOut size={15} />

              </button>

            )}

          </div>

        </div>

      </aside>

      {/* =====================================================
          RIGHT SIDE CONTENT
      ====================================================== */}

      <div
        className={`transition-all duration-300 ${
          collapsed ? "ml-[76px]" : "ml-[235px]"
        }`}
      >

        {/* =====================================================
            DASHBOARD PAGE
        ====================================================== */}

        {isDashboardPage ? (

          <main className="p-7 lg:p-8">

            {/* Header Banner (Work Monitoring Style) */}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7 pb-4 border-b border-[#e4e0ea]">

              <div className="flex items-start gap-3">
                <span className="w-1.5 h-11 rounded-full bg-[#9d859c] mt-0.5 shrink-0" />
                <div>
                  <h1 className="text-[22px] font-extrabold tracking-tight text-[#3b4252] uppercase">
                    Ticket Monitoring Dashboard
                  </h1>
                  <p className="text-[12px] text-[#7c788a] mt-0.5">
                    Track Progress &bull; Stay Organized &bull; Get Things Done
                  </p>
                </div>
              </div>

                  <div className="relative self-start sm:self-auto">

  {/* Existing Bell Button */}
  <button
    type="button"
    title="Notifications"
    onClick={() => {
      const nextState = !notificationPanelOpen;
      setNotificationPanelOpen(nextState);

      if (nextState) {
        loadNotifications();
      }
    }}
    className="relative w-10 h-10 flex items-center justify-center rounded-lg bg-white border border-[#dcd7e4] text-[#483f52] hover:bg-[#f4f1f7] transition cursor-pointer shadow-2xs"
  >
    <Bell size={19} />

    {unreadCount > 0 && (
      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">
        {unreadCount > 99 ? "99+" : unreadCount}
      </span>
    )}
  </button>

  {/* Notification Panel 
  {notificationPanelOpen && (
    <div className="absolute right-0 top-12 z-50 w-[350px] max-w-[90vw] bg-white rounded-xl border border-[#e3dfe8] shadow-[0_12px_35px_rgba(22,42,69,0.16)] overflow-hidden">

      <div className="flex items-center justify-between px-4 py-3 border-b border-[#eeeaf1]">
        <div>
          <h3 className="text-[13px] font-bold text-[#483f52]">
            Notifications
          </h3>
          <p className="text-[10px] text-[#8a8896] mt-0.5">
            Your ticket alerts
          </p>
        </div>

        <button
          type="button"
          onClick={() => setNotificationPanelOpen(false)}
          className="w-7 h-7 flex items-center justify-center rounded-md text-[#8a8896] hover:bg-[#f4f1f7]"
        >
          <X size={15} />
        </button>
      </div>

      <div className="max-h-[380px] overflow-y-auto">

        {notificationLoading ? (
          <div className="py-8 text-center text-[12px] text-[#8a8896]">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-10 text-center">
            <Bell size={24} className="mx-auto text-[#b8b0c2] mb-2" />
            <p className="text-[12px] font-semibold text-[#6e6a7c]">
              No notifications yet
            </p>
            <p className="text-[10px] text-[#9a96a5] mt-1">
              New ticket alerts will appear here
            </p>
          </div>
        ) : (
          notifications.map((item) => {
            const type = item.notificationType ?? item.NotificationType;
            const ticketNo = item.ticketNo ?? item.TicketNo;
            const priority = item.priority ?? item.Priority;
            const dueDate = item.slaDueDate ?? item.SLADueDate;
            const isRead = item.isRead ?? item.IsRead;

            return (
              <div
                key={item.notificationID ?? item.NotificationID}
                className={`px-4 py-3 border-b border-[#f0edf3] ${
                  !isRead ? "bg-[#faf8fc]" : "bg-white"
                }`}
              >
                <div className="flex items-start gap-3">

                  <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center ${
                    type === "Critical"
                      ? "bg-red-50 text-red-600"
                      : "bg-[#f1eef5] text-[#806b85]"
                  }`}>
                    {type === "Critical"
                      ? <AlertTriangle size={16} />
                      : <Ticket size={16} />
                    }
                  </div>

                  <div className="min-w-0 flex-1">

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-[#483f52]">
                        {type === "Critical"
                          ? "Critical Ticket Alert"
                          : type === "SLA Warning"
                          ? "SLA Deadline Approaching"
                          : "Ticket Assigned"}
                      </span>

                      {!isRead && (
                        <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                      )}
                    </div>

                    <p className="text-[11px] text-[#6e6a7c] mt-1">
                      Ticket: <strong>{ticketNo || "N/A"}</strong>
                    </p>

                    <p className="text-[11px] text-[#6e6a7c] mt-1">
                      Priority: <strong>{priority || "N/A"}</strong>
                    </p>

                    <p className="text-[10px] text-[#8a8896] mt-1">
                      SLA Due: {dueDate
                        ? new Date(dueDate).toLocaleString()
                        : "Not available"}
                    </p>

                  </div>
                </div>
              </div>
            );
          })
        )}

      </div>
    </div>
  )}
*/}


{/* Notification Panel */}
{notificationPanelOpen && (
  <div className="absolute right-0 top-12 z-50 w-[370px] max-w-[90vw] bg-white rounded-2xl border border-[#e3dfe8] shadow-[0_18px_45px_rgba(22,42,69,0.20)] overflow-hidden">

    {/* Panel Header */}
    <div className="bg-[#162a45] px-4 py-4">

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-3">

          <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-white">
            <Bell size={18} />
          </div>

          <div>
            <h3 className="text-[14px] font-bold text-white">
              Notifications
            </h3>

            <p className="text-[10px] text-[#d5ced9] mt-0.5">
              Your ticket alerts
            </p>
          </div>

        </div>

        <button
          type="button"
          onClick={() => setNotificationPanelOpen(false)}
          className="w-8 h-8 flex items-center justify-center rounded-lg text-[#d5ced9] hover:bg-white/10 hover:text-white transition cursor-pointer"
        >
          <X size={16} />
        </button>

      </div>

      <div className="flex items-center justify-between mt-4">

        <span className="text-[11px] text-[#d5ced9]">
          {unreadCount} unread notifications
        </span>

        <span className="px-2.5 py-1 rounded-md bg-[#9d859c]/25 text-[#f0e7f0] text-[10px] font-semibold">
          TIXNOVA ALERTS
        </span>

      </div>

    </div>

    {/* Notification List */}
    <div className="max-h-[380px] overflow-y-auto bg-[#f6f5f8]">

      {notificationLoading ? (

        <div className="py-10 text-center">
          <LoaderCircle
            size={22}
            className="mx-auto text-[#9d859c] animate-spin"
          />

          <p className="text-[12px] text-[#7c788a] mt-2">
            Loading notifications...
          </p>
        </div>

      ) : notifications.length === 0 ? (

        <div className="py-10 text-center">

          <div className="w-12 h-12 rounded-2xl bg-[#eeeaf1] flex items-center justify-center mx-auto mb-3">
            <Bell size={22} className="text-[#9d859c]" />
          </div>

          <p className="text-[12px] font-bold text-[#483f52]">
            No notifications yet
          </p>

          <p className="text-[10px] text-[#8a8896] mt-1">
            New ticket alerts will appear here
          </p>

        </div>

      ) : (

        notifications.map((item) => {

          const type =
            item.notificationType ?? item.NotificationType;

          const ticketNo =
            item.ticketNo ?? item.TicketNo;

          const priority =
            item.priority ?? item.Priority;

          const dueDate =
            item.slaDueDate ?? item.SLADueDate;

          const isRead =
            item.isRead ?? item.IsRead;

          const isCritical = type === "Critical";
          const isSLAWarning = type === "SLA Warning";

          const remainingTime = dueDate
            ? (() => {
                const difference =
                  new Date(dueDate).getTime() - Date.now();

                if (difference <= 0) {
                  return "SLA Deadline Passed";
                }

                const hours = Math.floor(
                  difference / (1000 * 60 * 60)
                );

                const minutes = Math.floor(
                  (difference % (1000 * 60 * 60)) /
                  (1000 * 60)
                );

                const days = Math.floor(hours / 24);
                const remainingHours = hours % 24;

                if (days > 0) {
                  return `${days}d ${remainingHours}h remaining`;
                }

                return `${hours}h ${minutes}m remaining`;
              })()
            : "Not available";

          return (

            <div
              key={item.notificationID ?? item.NotificationID}
              className={`mx-3 my-2 rounded-xl border overflow-hidden transition ${
                !isRead
                  ? "bg-white border-[#d8cbdc] shadow-[0_3px_10px_rgba(72,63,82,0.06)]"
                  : "bg-white border-[#e9e5ed]"
              }`}
            >

              {/* Alert Accent */}
              <div className={`h-[3px] ${
                isCritical
                  ? "bg-red-600"
                  : isSLAWarning
                  ? "bg-[#c99624]"
                  : "bg-[#9d859c]"
              }`} />

              <div className="p-3">

                <div className="flex items-start gap-3">

                  {/* Alert Icon */}
                  <div className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${
                    isCritical
                      ? "bg-red-50 text-red-600"
                      : isSLAWarning
                      ? "bg-[#fbf4e5] text-[#b1811d]"
                      : "bg-[#f1eef5] text-[#806b85]"
                  }`}>

                    {isCritical ? (
                      <AlertTriangle size={17} />
                    ) : isSLAWarning ? (
                      <Clock3 size={17} />
                    ) : (
                      <Ticket size={17} />
                    )}

                  </div>

                  {/* Alert Information */}
                  <div className="min-w-0 flex-1">

                    <div className="flex items-center justify-between gap-2">

                      <span className="text-[12px] font-bold text-[#483f52]">
                        {isCritical
                          ? "Critical Ticket Alert"
                          : isSLAWarning
                          ? "SLA Deadline Approaching"
                          : "Ticket Assigned"}
                      </span>

                      {!isRead && (
                        <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                      )}

                    </div>

                    <p className="text-[11px] text-[#6e6a7c] mt-2">
                      Ticket Number:
                      <strong className="ml-1 text-[#162a45]">
                        {ticketNo || "N/A"}
                      </strong>
                    </p>

                    <div className="flex items-center justify-between mt-2">

                      <span className="text-[10px] text-[#8a8896]">
                        Priority
                      </span>

                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        isCritical
                          ? "bg-red-50 text-red-700"
                          : priority === "High"
                          ? "bg-[#fbf4e5] text-[#9a7014]"
                          : "bg-[#f1eef5] text-[#6c6278]"
                      }`}>
                        {priority || "N/A"}
                      </span>

                    </div>

                    <div className="mt-2 pt-2 border-t border-[#f0edf3]">

                      <p className="text-[10px] text-[#8a8896]">
                        SLA Due Date
                      </p>

                      <p className="text-[11px] font-semibold text-[#483f52] mt-0.5">
                        {dueDate
                          ? new Date(dueDate).toLocaleString()
                          : "Not available"}
                      </p>

                      <div className={`flex items-center gap-1.5 mt-2 text-[10px] font-semibold ${
                        remainingTime === "SLA Deadline Passed"
                          ? "text-red-600"
                          : isSLAWarning
                          ? "text-[#b1811d]"
                          : "text-[#537d65]"
                      }`}>

                        <Clock3 size={12} />

                        {remainingTime}

                      </div>

                    </div>

                  </div>

                </div>

              </div>

            </div>

          );

        })

      )}

    </div>

    {/* Panel Footer */}
    <div className="px-4 py-3 bg-white border-t border-[#e9e5ed]">

      <button
        type="button"
        onClick={markAllNotificationsAsRead}
        disabled={unreadCount === 0}
        className={`w-full h-9 rounded-lg text-[11px] font-semibold transition ${
          unreadCount > 0
            ? "bg-[#162a45] text-white hover:bg-[#243d5d] shadow-sm cursor-pointer"
            : "bg-[#f1eef4] text-[#aaa4b2] cursor-not-allowed"
        }`}
      >
        Mark All as Read
      </button>

    </div>

  </div>
)}
</div>
         </div>

            {/* =====================================================
                KPI CARDS (SPLIT ICON PANEL + METRIC)
            ====================================================== */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-4">

              {cards.map((card) => {

                const Icon = card.icon;
                const RightIcon = card.rightIcon;

                return (

                  <div
                    key={card.title}
                    onClick={
                      card.clickable
                        ? () => navigate("/Dashboard/tickets")
                        : undefined
                    }
                    className={`group bg-white rounded-xl border ${card.borderColor} overflow-hidden shadow-[0_4px_16px_rgba(72,63,82,0.05)] hover:shadow-[0_10px_24px_rgba(72,63,82,0.09)] transition-all duration-200 flex items-stretch ${
                      card.clickable ? "cursor-pointer" : ""
                    }`}
                  >

                    {/* Left Colored Icon Block */}
                    <div
                      className={`w-14 shrink-0 flex flex-col items-center justify-center gap-1.5 ${card.panelBg}`}
                    >
                      <Icon size={20} strokeWidth={2.2} />
                      <RightIcon size={14} strokeWidth={2} className="opacity-85" />
                    </div>

                    {/* Right Content Area */}
                    <div className="flex-1 p-3.5 min-w-0 flex flex-col justify-between">

                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10.5px] font-bold tracking-wider uppercase text-[#6e6a7c] truncate">
                          {card.title}
                        </span>
                        {card.clickable && (
                          <ArrowUpRight
                            size={13}
                            className="text-[#8a8896] group-hover:text-[#483f52] shrink-0"
                          />
                        )}
                      </div>

                      <div className="my-1">
                        <h3 className={`text-[26px] font-extrabold leading-tight tracking-tight ${card.valueColor}`}>
                          {loading ? "—" : card.value}
                        </h3>
                      </div>

                      <p className={`text-[11px] font-semibold truncate ${card.subColor}`}>
                        {card.description}
                      </p>

                    </div>

                  </div>

                );

              })}

            </div>

            {/* =====================================================
                MAIN DASHBOARD PANELS
            ====================================================== */}

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6">

              {/* Ticket Overview */}

              <div className=" bg-white rounded-xl border border-[#e3dfe8] p-6 shadow-[0_4px_16px_rgba(72,63,82,0.05)]">

                <div className="flex items-center justify-between pb-3 border-b border-[#f0edf3]">

                  <div>

                    <h3 className="text-[15px] font-bold uppercase tracking-wide text-[#483f52]">
                      Ticket Status Overview
                    </h3>

                    <p className="text-[12px] text-[#8a8896] mt-0.5">
                      Current ticket status distribution
                    </p>

                  </div>

                  <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#f4f1f7] text-[#6c6278]">
                    Current
                  </span>

                </div>

               <div className="mt-5">
                 <TicketStatusChart
                   dashboard={dashboard}
                   loading={loading}
                 />
              </div> 
              </div>

              {/* Priority Panel */}

              {/* SLA Analytics */}

<div className="bg-white rounded-xl border border-[#e3dfe8] p-5 shadow-[0_4px_16px_rgba(72,63,82,0.05)]">

  <div className="pb-2 border-b border-[#f0edf3]">
    <h3 className="text-[15px] font-bold uppercase tracking-wide text-[#483f52]">
      SLA Analytics
    </h3>

    <p className="text-[12px] text-[#8a8896] mt-0.5">
      SLA Compliance vs SLA Breached
    </p>
  </div>

  <div className="mt-3">
    <SLAChart
      dashboard={dashboard}
      loading={loading}
    />
  </div>

</div>
   </div>
</main>
        ) : (

          /* =====================================================
              TICKET MASTER / USER MANAGEMENT
              OUTLET CONTENT
          ====================================================== */

          <main className="p-5 lg:p-6">

            <Outlet />

          </main>

        )}

      </div>

      {/* =====================================================
          CUSTOM LOGOUT CONFIRMATION MODAL
      ====================================================== */}

      {logoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#162a45]/45 backdrop-blur-[2px] p-4"
          onClick={() => setLogoutModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            className="w-full max-w-[390px] overflow-hidden rounded-2xl border border-[#e3dfe8] bg-white shadow-[0_24px_60px_-15px_rgba(22,42,69,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Theme Accent Strip */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#483f52] via-[#9d859c] to-[#483f52]" />

            <div className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ded8e6] bg-[#f4f1f7] text-[#483f52]">
                  <LogOut size={20} strokeWidth={2.2} />
                </div>

                <button
                  type="button"
                  onClick={() => setLogoutModalOpen(false)}
                  aria-label="Close modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#f6f5f8] hover:text-slate-700 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <h3
                id="logout-modal-title"
                className="mt-4 text-[18px] font-bold tracking-tight text-slate-800"
              >
                Confirm Logout
              </h3>

              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500">
                Are you sure you want to sign out of{" "}
                <span className="font-semibold text-[#483f52]">TIXNOVA</span>?
                You will need to log in again to access your workspace.
              </p>

            
              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setLogoutModalOpen(false)}
                  className="h-9 rounded-xl border border-[#e3dfe8] bg-white px-4 text-[12px] font-semibold text-slate-700 transition hover:bg-[#faf9fc] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmLogoutAction}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#483f52] px-4 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#5c5266] cursor-pointer"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


// =====================================================
// STATUS BAR
// =====================================================

function StatusBar({
  label,
  value,
  total,
  barColor = "bg-[#9d859c]",
}) {

  const percentage =
    total > 0 ? Math.round((value / total) * 100) : 0;

  return (

    <div>

      <div className="flex items-center justify-between mb-2">

        <span className="text-[13px] font-semibold text-[#483f52]">
          {label}
        </span>

        <span className="text-[12px] font-medium text-[#7c788a]">
          {value} ({percentage}%)
        </span>

      </div>

      <div className="h-2.5 bg-[#f1eef4] rounded-full overflow-hidden">

        <div
          className={`h-full ${barColor} rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        />

      </div>

    </div>

  );
}

export default Dashboard;