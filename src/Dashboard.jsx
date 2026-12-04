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
} from "lucide-react";

import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation,
} from "react-router-dom";

function Dashboard() {

  // =====================================================
  // SIDEBAR STATE
  // =====================================================

  const [collapsed, setCollapsed] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(true);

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
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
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

  const confirmLogout = window.confirm(
    "Are you sure you want to logout?"
  );

  if (!confirmLogout) {
    return;
  }

  localStorage.removeItem("token");
  localStorage.removeItem("RoleID");
  localStorage.removeItem("RoleName");
  localStorage.removeItem("username");
  localStorage.removeItem("UserName");
  localStorage.removeItem("UserID");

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
  src="/TIX.svg"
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
                className="ml-auto w-8 h-8 rounded-lg flex items-center justify-center text-[#b8b0c2] hover:bg-[#5c5266] hover:text-white transition"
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

              <button
                type="button"
                onClick={() => navigate("/Dashboard/tickets")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-[#dcd7e4] text-[12.5px] font-semibold text-[#483f52] hover:bg-[#9d859c] hover:text-white hover:border-[#9d859c] transition cursor-pointer self-start sm:self-auto shadow-2xs"
              >
                <span>View Tickets</span>
                <ArrowUpRight size={15} />
              </button>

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

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mt-7">

              {/* Ticket Overview */}

              <div className="xl:col-span-2 bg-white rounded-xl border border-[#e3dfe8] p-6 shadow-[0_4px_16px_rgba(72,63,82,0.05)]">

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

                <div className="mt-6 space-y-5">

                  <StatusBar
  label="Open"
  value={dashboard.openTickets}
  total={dashboard.totalTickets}
  barColor="bg-[#c99624]"
/>

<StatusBar
  label="In Progress"
  value={dashboard.inProgressTickets}
  total={dashboard.totalTickets}
  barColor="bg-[#5d8cae]"
/>

<StatusBar
  label="Resolved"
  value={dashboard.resolvedTickets}
  total={dashboard.totalTickets}
  barColor="bg-[#537d65]"
/>

<StatusBar
  label="Closed"
  value={dashboard.closedTickets}
  total={dashboard.totalTickets}
  barColor="bg-[#826fa1]"
/>

                </div>

              </div>

              {/* Priority Panel */}

              <div className="bg-white rounded-xl border border-[#e3dfe8] p-6 shadow-[0_4px_16px_rgba(72,63,82,0.05)]">

                <h3 className="text-[15px] font-bold uppercase tracking-wide text-[#483f52]">
                  Priority Attention
                </h3>

                <p className="text-[12px] text-[#8a8896] mt-0.5">
                  Tickets requiring attention
                </p>

                <div className="mt-6">

                  <div className="flex items-center justify-between p-4 rounded-xl bg-[#fbf5f7] border border-[#ebd7de]">

                    <div className="flex items-center gap-3">

                      <div className="w-10 h-10 rounded-lg bg-[#d693a6]/25 flex items-center justify-center text-[#a85c72]">

                        <AlertTriangle size={19} />

                      </div>

                      <div>

                        <p className="text-[13px] font-semibold text-[#483f52]">
                          High / Critical
                        </p>

                        <p className="text-[11px] text-[#8a8896]">
                          Priority tickets
                        </p>

                      </div>

                    </div>

                    <span className="text-[25px] font-extrabold text-[#a85c72]">
                      {loading ? "—" : dashboard.highCriticalTickets}
                    </span>

                  </div>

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