import React, { useEffect, useRef, useState } from "react";

function UserManagement() {
  const API_BASE = "https://localhost:44319/api/UserMaster";

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showSelectedPassword, setShowSelectedPassword] = useState(false);

  // =========================================================
  // USER MANAGEMENT PERMISSIONS
  // =========================================================

  const [permissionLoading, setPermissionLoading] = useState(true);

  const [canViewUsers, setCanViewUsers] = useState(false);
  const [canCreateUser, setCanCreateUser] = useState(false);
  const [canEditUser, setCanEditUser] = useState(false);
  const [canDeactivateUser, setCanDeactivateUser] = useState(false);
  const [canManageUserPermissions, setCanManageUserPermissions] = useState(false);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");


const [pageNumber, setPageNumber] = useState(1);
const [pageSize] = useState(10);
const [totalFiltered, setTotalFiltered] = useState(0);
const [totalPages, setTotalPages] = useState(0);
const [activeUsers, setActiveUsers] = useState(0);
const [inactiveUsers, setInactiveUsers] = useState(0);
const [totalUsers, setTotalUsers] = useState(0);


  const [showPanel, setShowPanel] = useState(false);
  const [editingUser, setEditingUser] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const messageRef = useRef(null);
  const errorRef = useRef(null);
  useEffect(() => {
    if (message) {
      messageRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    } else if (error) {
      errorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [message, error]);

  const [formData, setFormData] = useState({
    UserID: 0,
    UserName: "",
    Password: "",
    EmailID: "",
    Mobile: "",
    RoleID: "",
    IsActive: true,
  });

  // =========================================================
  // TOKEN
  // =========================================================

  const getToken = () => {
    return (
      localStorage.getItem("token") ||
      localStorage.getItem("Token") ||
      localStorage.getItem("accessToken") ||
      localStorage.getItem("AccessToken") ||
      ""
    );
  };

  const getHeaders = () => {
    const token = getToken();

    return {
      "Content-Type": "application/json",
      ...(token
        ? {
            Authorization: `Bearer ${token}`,
          }
        : {}),
    };
  };

  // =========================================================
  // RESPONSE DATA HELPER
  // =========================================================

  const getResponseData = (result) => {
    return result?.Data ?? result?.data ?? null;
  };

  // =========================================================
  // SHOW / HIDE SELECTED USER PASSWORD
  // =========================================================

  const getSelectedPassword = () => {
    return (
      selectedUser?.Password ??
      selectedUser?.password ??
      ""
    );
  };


  // =========================================================
  // GET USER LIST
  // =========================================================

  const getUserList = async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        SearchText: search.trim(),
        PageNumber: String(pageNumber),
        PageSize: String(pageSize),
      });

      if (roleFilter) {
        params.append("RoleID", roleFilter);
      }

      if (statusFilter === "Active") {
        params.append("IsActive", "true");
      } else if (statusFilter === "Inactive") {
        params.append("IsActive", "false");
      }

      const response = await fetch(
        `${API_BASE}/GetUserList?${params.toString()}`,
        {
          method: "GET",
          headers: getHeaders(),
        }
      );

      const result = await response.json();

      console.log("GetUserList Response:", result);

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to load users."
        );
      }

      const responseData = getResponseData(result) || {};

      const data =
        responseData.Users ??
        responseData.users ??
        [];

      console.log("Users from API:", data);

      setUsers(data);

      const filteredCount =
        responseData.TotalFiltered ??
        responseData.totalFiltered ??
        0;

      setTotalFiltered(filteredCount);

      setTotalUsers(
        responseData.TotalUsers ??
        responseData.totalUsers ??
        0
      );

      setActiveUsers(
        responseData.ActiveUsers ??
        responseData.activeUsers ??
        0
      );

      setInactiveUsers(
        responseData.InactiveUsers ??
        responseData.inactiveUsers ??
        0
      );

      setTotalPages(Math.ceil(filteredCount / pageSize));

      if (data.length > 0) {
        setSelectedUser((previous) => {
          if (!previous) {
            return data[0];
          }

          return (
            data.find(
              (x) =>
                Number(x.UserID ?? x.userID) ===
                Number(previous.UserID ?? previous.userID)
            ) || data[0]
          );
        });
      } else {
        setSelectedUser(null);
      }
    } catch (err) {
      console.error("GetUserList Error:", err);

      setUsers([]);
      setSelectedUser(null);

      setError(err.message || "Unable to load users.");
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // GET ROLES
  // =========================================================

  const getRoles = async () => {
    try {
      const response = await fetch(`${API_BASE}/GetRoles`, {
        method: "GET",
        headers: getHeaders(),
      });

      const result = await response.json();

      console.log("GetRoles Response:", result);

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to load roles."
        );
      }

      const responseData = getResponseData(result);

      const data = Array.isArray(responseData)
        ? responseData
        : [];

      setRoles(data);

      console.log("Roles from API:", data);
    } catch (err) {
      console.error("GetRoles Error:", err);

      setRoles([]);

      setError(err.message || "Unable to load roles.");
    }
  };

 
  // =========================================================
  // LOAD MY PERMISSIONS
  // =========================================================

  useEffect(() => {
    const loadMyPermissions = async () => {
      const roleName = (
        localStorage.getItem("RoleName") || ""
      ).trim().toLowerCase();

      // Admin bypass
      if (roleName === "admin") {
        setCanViewUsers(true);
        setCanCreateUser(true);
        setCanEditUser(true);
        setCanDeactivateUser(true);
        setCanManageUserPermissions(true);

        await getRoles();

        setPermissionLoading(false);
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE}/GetMyPermissions`,
          {
            method: "GET",
            headers: getHeaders(),
          }
        );

        const result = await response.json();

        if (!response.ok || result?.Status === 0) {
          throw new Error("Unable to load permissions.");
        }

        const permissions = getResponseData(result) || [];

        const hasPermission = (permissionKey) => {
          const permission = permissions.find(
            (p) =>
              (p.PermissionKey ?? p.permissionKey) === permissionKey
          );

          const allowed =
            permission?.IsAllowed ?? permission?.isAllowed;

          return allowed === true || allowed === 1;
        };

        const view = hasPermission("User.View");
        const create = hasPermission("User.Create");
        const edit = hasPermission("User.Edit");
        const deactivate = hasPermission("User.Deactivate");

        const managePermissions = hasPermission(
          "User.ManagePermissions"
        );

        setCanViewUsers(view);
        setCanCreateUser(create);
        setCanEditUser(edit);
        setCanDeactivateUser(deactivate);
        setCanManageUserPermissions(managePermissions);

        if (create || (view && edit)) {
          await getRoles();
        }
      } catch (err) {
        console.error("User Permission Error:", err);
        setError(err.message || "Unable to load permissions.");
      } finally {
        setPermissionLoading(false);
      }
    };

    loadMyPermissions();
  }, []);

  // =========================================================
  // SERVER SIDE USER LIST FETCH
  // =========================================================

  useEffect(() => {
    if (!permissionLoading && canViewUsers) {
      getUserList();
    }
  }, [
    permissionLoading,
    canViewUsers,
    search,
    roleFilter,
    statusFilter,
    pageNumber,
  ]);

 
  // =========================================================
  // INITIALS
  // =========================================================

  const getInitials = (name) => {
    if (!name) return "U";

    return String(name)
      .trim()
      .split(/\s+/)
      .map((x) => x.charAt(0))
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  // =========================================================
  // OPEN NEW USER
  // =========================================================

  const openNewUser = () => {
    setMessage("");
    setError("");

    setEditingUser(false);

    setFormData({
      UserID: 0,
      UserName: "",
      Password: "",
      EmailID: "",
      Mobile: "",
      RoleID:
        roles.length > 0
          ? roles[0].RoleID ?? roles[0].roleID
          : "",
      IsActive: true,
    });

    setShowPanel(true);
  };

  // =========================================================
  // OPEN EDIT
  // =========================================================

  const openEditUser = async (user) => {
    try {
      setMessage("");
      setError("");

      const userID =
        user.UserID ?? user.userID;

      const response = await fetch(
        `${API_BASE}/GetUserByID?UserID=${userID}`,
        {
          method: "GET",
          headers: getHeaders(),
        }
      );

      const result = await response.json();

      console.log("GetUserByID Response:", result);

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to load user."
        );
      }

      const data = getResponseData(result);

      if (!data) {
        throw new Error("User data not found.");
      }

      setEditingUser(true);

      setFormData({
        UserID:
          data.UserID ?? data.userID ?? 0,

        UserName:
          data.UserName ??
          data.userName ??
          "",

        Password: "",

        EmailID:
          data.EmailID ??
          data.emailID ??
          "",

        Mobile:
          data.Mobile ??
          data.mobile ??
          "",

        RoleID:
          data.RoleID ??
          data.roleID ??
          "",

        IsActive:
          data.IsActive ??
          data.isActive ??
          true,
      });

      setShowPanel(true);
    } catch (err) {
      console.error("GetUserByID Error:", err);

      setError(err.message || "Unable to load user.");
    }
  };

  // =========================================================
  // FORM CHANGE
  // =========================================================

  const handleChange = (e) => {
    const {
      name,
      value,
      type,
      checked,
    } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]:
        type === "checkbox"
          ? checked
          : value,
    }));
  };

  // =========================================================
  // ADD USER
  // =========================================================

  const addUser = async () => {
    const payload = {
      UserName: formData.UserName,
      Password: formData.Password,
      EmailID: formData.EmailID,
      Mobile: formData.Mobile,
      RoleID: Number(formData.RoleID),
      IsActive: formData.IsActive,
    };

    console.log("AddUser Payload:", payload);

    const response = await fetch(
      `${API_BASE}/AddUser`,
      {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();

    console.log("AddUser Response:", result);

    if (!response.ok) {
      throw new Error(
        result?.Message ||
          result?.message ||
          "Unable to create user."
      );
    }

    return result;
  };

  // =========================================================
  // UPDATE USER
  // =========================================================

  const updateUser = async () => {
    const payload = {
      UserID: Number(formData.UserID),
      UserName: formData.UserName,

      EmailID: formData.EmailID,
      Mobile: formData.Mobile,
      RoleID: Number(formData.RoleID),
      IsActive: formData.IsActive,
    };

    console.log("UpdateUser Payload:", payload);

    const response = await fetch(
      `${API_BASE}/UpdateUser`,
      {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();

    console.log("UpdateUser Response:", result);

    if (!response.ok) {
      throw new Error(
        result?.Message ||
          result?.message ||
          "Unable to update user."
      );
    }

    return result;
  };

  // =========================================================
  // CHANGE USER PASSWORD
  // =========================================================

  const handleChangePassword = async () => {
    setMessage("");
    setError("");

    if (!newPassword.trim()) {
      setError("New password is required.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    try {
      setPasswordSaving(true);

      const payload = {
        UserID: Number(formData.UserID),
        NewPassword: newPassword,
        ConfirmPassword: confirmNewPassword,
      };

      const response = await fetch(
        `${API_BASE}/ChangeUserPassword`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to change password."
        );
      }

      setShowPasswordModal(false);
      setNewPassword("");
      setConfirmNewPassword("");

      setMessage("Password changed successfully.");

      await getUserList();
    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setPasswordSaving(false);
    }
  };

  // =========================================================
  // SAVE
  // =========================================================

  const handleSave = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!formData.UserName.trim()) {
      setError("Username is required.");
      return;
    }

    if (
      !editingUser &&
      !formData.Password.trim()
    ) {
      setError("Password is required.");
      return;
    }

    if (!formData.EmailID.trim()) {
      setError("Email is required.");
      return;
    }

    if (!formData.RoleID) {
      setError("Please select a role.");
      return;
    }

    try {
      setSaving(true);

      if (editingUser) {
        await updateUser();

        setMessage("User updated successfully.");
      } else {
        await addUser();

        setMessage("User created successfully.");
      }

      setShowPanel(false);

      await getUserList();
    } catch (err) {
      console.error(err);

      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // ACTIVATE / DEACTIVATE USER
  // =========================================================

  const handleUserStatusChange = async (user) => {
    const userName =
      user.UserName ??
      user.userName ??
      "this user";

    const currentStatus =
      user.IsActive ?? user.isActive;

    const newStatus = !currentStatus;

    const action = newStatus
      ? "activate"
      : "deactivate";

    const confirmChange = window.confirm(
      `Are you sure you want to ${action} "${userName}"?`
    );

    if (!confirmChange) {
      return;
    }

    try {
      setMessage("");
      setError("");

      const userID =
        user.UserID ?? user.userID;

      const response = await fetch(
        `${API_BASE}/UpdateUserStatus?UserID=${userID}&IsActive=${newStatus}`,
        {
          method: "PUT",
          headers: getHeaders(),
        }
      );

      const result = await response.json();

      console.log("UpdateUserStatus Response:", result);

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            `Unable to ${action} user.`
        );
      }

      setMessage(
        result?.Message ||
          result?.message ||
          `User ${action}d successfully.`
      );

      await getUserList();
    } catch (err) {
      console.error("User Status Change Error:", err);

      setError(
        err.message || "Unable to update user status."
      );
    }
  };

  // =========================================================
// CLEAR FILTERS
// =========================================================

const clearFilters = () => {
  setSearch("");
  setRoleFilter("");
  setStatusFilter("");
  setPageNumber(1);
};

  // =========================================================
  // UI
  // =========================================================

  return (
    <div className="min-h-[calc(100vh-50px)] bg-[#f6f5f8] p-4 font-sans text-slate-800">

      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-bold tracking-wide text-slate-800">
            USER MANAGEMENT
          </h1>

          <p className="mt-1 text-[12px] text-slate-500">
            Manage users, roles and account status
          </p>
        </div>

        {canCreateUser && (
          <button
            type="button"
            onClick={openNewUser}
            className="flex h-[38px] items-center gap-1.5 rounded-lg bg-[#483f52] px-4 text-[12px] font-semibold text-white transition hover:bg-[#5c5266] cursor-pointer"
          >
            <span className="text-[17px]">＋</span>
            New User
          </button>
        )}
      </div>

      {/* =====================================================
          MESSAGE
      ====================================================== */}

      {message && (
        <div
          ref={messageRef}
          className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700"
        >
          {message}
        </div>
      )}
      {error && (
        <div
          ref={errorRef}
          className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700"
        >
          {error}
        </div>
      )}

      {/* =====================================================
          PERMISSION CHECK + USER VIEW
      ====================================================== */}

      {permissionLoading ? (
        <div className="rounded-xl border border-[#e3dfe8] bg-white p-8 text-center text-[12px] text-slate-500 shadow-2xs">
          Checking permissions...
        </div>
      ) : canViewUsers ? (
        <>
          {/* =====================================================
              SUMMARY
          ====================================================== */}

          <div className="mb-3 grid grid-cols-1 gap-3 md:grid-cols-3">

            <div className="flex items-center gap-3 rounded-xl border border-[#e3dfe8] bg-white p-3 shadow-2xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f4f1f7] text-[18px] text-[#483f52]">
                👥
              </div>

              <div>
                <div className="text-[10px] font-bold tracking-wider text-slate-400">
                  TOTAL USERS
                </div>

                <div className="text-[20px] font-bold text-slate-800">
                  {totalUsers}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#e3dfe8] bg-white p-3 shadow-2xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-[17px] text-emerald-700">
                ●
              </div>

              <div>
                <div className="text-[10px] font-bold tracking-wider text-slate-400">
                  ACTIVE
                </div>

                <div className="text-[20px] font-bold text-slate-800">
                  {activeUsers}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#e3dfe8] bg-white p-3 shadow-2xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-[17px] text-rose-700">
                ●
              </div>

              <div>
                <div className="text-[10px] font-bold tracking-wider text-slate-400">
                  INACTIVE
                </div>

                <div className="text-[20px] font-bold text-slate-800">
                  {inactiveUsers}
                </div>
              </div>
            </div>

          </div>

          {/* =====================================================
              FILTER BAR
          ====================================================== */}

          <div className="mb-3 flex flex-col gap-2 rounded-xl border border-[#e3dfe8] bg-white p-2 shadow-2xs md:flex-row">

            <div className="flex h-7 flex-1 items-center rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 focus-within:border-[#9d859c] focus-within:bg-white">
              <span className="mr-2 text-[18px] text-slate-400">
                ⌕
              </span>

              <input
                type="text"
                value={search}
                onChange={(e) => {
  setSearch(e.target.value);
  setPageNumber(1);
}}
                placeholder="Search user, username, email or mobile..."
                className="w-full border-0 bg-transparent text-[12px] text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => {
  setRoleFilter(e.target.value);
  setPageNumber(1);
}}
              className="h-7 min-w-[150px] rounded-lg border border-slate-200 bg-[#faf9fc] px-2 text-[12px] text-slate-700 outline-none focus:border-[#9d859c] focus:bg-white"
            >
              <option value="">
                All Roles
              </option>

              {roles.map((role) => (
                <option
                  key={role.RoleID ?? role.roleID}
                  value={role.RoleID ?? role.roleID}
                >
                  {role.RoleName ?? role.roleName}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
  setStatusFilter(e.target.value);
  setPageNumber(1);
}}
              className="h-7 min-w-[145px] rounded-lg border border-slate-200 bg-[#faf9fc] px-2 text-[12px] text-slate-700 outline-none focus:border-[#9d859c] focus:bg-white"
            >
              <option value="">
                All Status
              </option>

              <option value="Active">
                Active
              </option>

              <option value="Inactive">
                Inactive
              </option>
            </select>

            {(search || roleFilter || statusFilter) && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-8 rounded-lg border border-[#e3dfe8] bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-[#faf9fc] cursor-pointer"
              >
                Clear
              </button>
            )}

          </div>

          {/* =====================================================
              MAIN WORKSPACE
          ====================================================== */}

          <div className="grid min-h-[540px] grid-cols-1 overflow-hidden rounded-xl border border-[#e3dfe8] bg-white shadow-2xs lg:grid-cols-[390px_1fr]">

            {/* ===================================================
                USER LIST
            ==================================================== */}

            <div className="border-b border-[#e3dfe8] bg-[#faf9fc] lg:border-b-0 lg:border-r">

              <div className="flex h-12 items-center justify-between border-b border-[#e3dfe8] px-4">
                <span className="text-[11px] font-bold tracking-wider text-[#5c5266]">
                  USERS
                </span>

                <span className="rounded-full bg-[#483f52] px-2 py-0.5 text-[10px] font-semibold text-white">
                  {totalFiltered}
                </span>
              </div>

              <div className="max-h-[540px] overflow-y-auto p-2">

                {loading ? (
                  <div className="py-10 text-center text-[12px] text-slate-400">
                    Loading users...
                  </div>
                ) : users.length === 0 ? (
                  <div className="py-10 text-center text-[12px] text-slate-400">
                    No users found.
                  </div>
                ) : (
                  users.map((user) => {
                    const userID =
                      user.UserID ?? user.userID;

                    const loginName =
                      user.UserName ??
                      user.userName ??
                      "";

                    const roleName =
                      user.RoleName ??
                      user.roleName ??
                      "-";

                    const isActive =
                      user.IsActive ??
                      user.isActive;

                    const isSelected =
                      selectedUser &&
                      Number(
                        selectedUser.UserID ??
                          selectedUser.userID
                      ) === Number(userID);

                    return (
                      <button
                        type="button"
                        key={userID}
                        onClick={() =>
                          setSelectedUser(user)
                        }
                        className={`mb-1 flex w-full items-center gap-2.5 rounded-lg border p-2.5 text-left transition cursor-pointer ${
                          isSelected
                            ? "border-[#9d859c] bg-white shadow-2xs"
                            : "border-transparent hover:bg-[#f4f1f7]"
                        }`}
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#483f52] text-[12px] font-bold text-white">
                          {getInitials(loginName)}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mt-0.5 truncate text-[12px] font-semibold text-slate-800">
                            {loginName || "-"}
                          </div>

                          <div className="mt-1.5 flex items-center gap-2">
                            <span className="text-[10px] text-slate-500">
                              {roleName}
                            </span>

                            <span
                              className={`text-[10px] font-semibold ${
                                isActive
                                  ? "text-emerald-700"
                                  : "text-rose-700"
                              }`}
                            >
                              ●{" "}
                              {isActive
                                ? "Active"
                                : "Inactive"}
                            </span>
                          </div>
                        </div>

                        <span className="text-[20px] text-slate-400">
                          ›
                        </span>
                      </button>
                    );
                  })
                )}

              </div>
                            {/* PAGINATION */}

              <div className="flex items-center justify-between border-t border-[#e3dfe8] bg-white px-3 py-3">

                <span className="text-[10px] text-slate-500">
                  {totalFiltered === 0
                    ? "0 users"
                    : `${(pageNumber - 1) * pageSize + 1}-${Math.min(
                        pageNumber * pageSize,
                        totalFiltered
                      )} of ${totalFiltered}`}
                </span>

                <div className="flex items-center gap-2">

                  <button
                    type="button"
                    disabled={pageNumber <= 1 || loading}
                    onClick={() =>
                      setPageNumber((previous) =>
                        Math.max(1, previous - 1)
                      )
                    }
                    className="h-7 rounded-md border border-[#e3dfe8] bg-white px-2.5 text-[10px] font-semibold text-slate-700 hover:bg-[#faf9fc] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <span className="text-[10px] font-semibold text-slate-600">
                    {pageNumber} / {Math.max(totalPages, 1)}
                  </span>

                  <button
                    type="button"
                    disabled={
                      pageNumber >= totalPages ||
                      totalPages === 0 ||
                      loading
                    }
                    onClick={() =>
                      setPageNumber((previous) =>
                        Math.min(totalPages, previous + 1)
                      )
                    }
                    className="h-7 rounded-md border border-[#e3dfe8] bg-white px-2.5 text-[10px] font-semibold text-slate-700 hover:bg-[#faf9fc] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>

                </div>
              </div>
            </div>

            {/* ===================================================
                USER DETAIL
            ==================================================== */}

            <div className="bg-white">

              {!selectedUser ? (
                <div className="flex min-h-[540px] flex-col items-center justify-center text-slate-400">
                  <div className="text-[38px]">
                    👤
                  </div>

                  <h3 className="mt-3 text-[15px] font-semibold text-slate-700">
                    No User Selected
                  </h3>

                  <p className="mt-1 text-[12px]">
                    Select a user from the list.
                  </p>
                </div>
              ) : (
                <>
                  {/* PROFILE HEADER */}

                  <div className="flex flex-col justify-between gap-4 border-b border-[#e3dfe8] p-5 md:flex-row md:items-center">

                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#483f52] text-[16px] font-bold text-white">
                        {getInitials(
                          selectedUser.UserName ??
                            selectedUser.userName ??
                            ""
                        )}
                      </div>

                      <div>
                        <h2 className="text-[18px] font-bold text-slate-800">
                          {selectedUser.UserName ??
                            selectedUser.userName ??
                            "-"}
                        </h2>

                        <div
                          className={`mt-1 text-[10px] font-semibold ${
                            (selectedUser.IsActive ??
                              selectedUser.isActive)
                              ? "text-emerald-700"
                              : "text-rose-700"
                          }`}
                        >
                          ●{" "}
                          {(selectedUser.IsActive ??
                            selectedUser.isActive)
                            ? "Active Account"
                            : "Inactive Account"}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">

                      {canViewUsers && canEditUser && (
                        <button
                          type="button"
                          onClick={() =>
                            openEditUser(selectedUser)
                          }
                          className="h-8 rounded-lg border border-[#e3dfe8] bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-[#faf9fc] cursor-pointer"
                        >
                          Edit
                        </button>
                      )}

                      {canViewUsers &&
                        canDeactivateUser &&
                        (selectedUser.IsActive ??
                          selectedUser.isActive) === true && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUserStatusChange(selectedUser)
                            }
                            className="h-8 rounded-lg border border-rose-200 bg-rose-50 px-3 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                          >
                            Deactivate
                          </button>
                        )}

                      {canViewUsers &&
                        canDeactivateUser &&
                        (selectedUser.IsActive ??
                          selectedUser.isActive) === false && (
                          <button
                            type="button"
                            onClick={() =>
                              handleUserStatusChange(selectedUser)
                            }
                            className="h-8 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          >
                            Activate
                          </button>
                        )}

                    </div>
                  </div>

                  {/* INFORMATION */}

                  <div className="border-b border-[#e3dfe8] p-5">

                    <div className="mb-3 text-[10px] font-bold tracking-wider text-[#5c5266]">
                      USER INFORMATION
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">

                      {/* USERNAME */}
                      <div className="rounded-xl border border-[#e3dfe8] bg-[#faf9fc] p-3">
                        <div className="mb-1 text-[9px] font-bold tracking-wider text-slate-400">
                          USERNAME
                        </div>

                        <div className="text-[12px] font-semibold text-slate-800">
                          {selectedUser.UserName ?? selectedUser.userName ?? "-"}
                        </div>
                      </div>

                      {/* EMAIL */}
                      <div className="rounded-xl border border-[#e3dfe8] bg-[#faf9fc] p-3">
                        <div className="mb-1 text-[9px] font-bold tracking-wider text-slate-400">
                          EMAIL ADDRESS
                        </div>

                        <div className="break-all text-[12px] font-semibold text-slate-800">
                          {selectedUser.EmailID ?? selectedUser.emailID ?? "-"}
                        </div>
                      </div>

                      {/* MOBILE */}
                      <div className="rounded-xl border border-[#e3dfe8] bg-[#faf9fc] p-3">
                        <div className="mb-1 text-[9px] font-bold tracking-wider text-slate-400">
                          MOBILE NUMBER
                        </div>

                        <div className="text-[12px] font-semibold text-slate-800">
                          {selectedUser.Mobile ?? selectedUser.mobile ?? "-"}
                        </div>
                      </div>

                      {/* ROLE */}
                      <div className="rounded-xl border border-[#e3dfe8] bg-[#faf9fc] p-3">
                        <div className="mb-1 text-[9px] font-bold tracking-wider text-slate-400">
                          ROLE
                        </div>

                        <div className="text-[12px] font-semibold text-slate-800">
                          {selectedUser.RoleName ?? selectedUser.roleName ?? "-"}
                        </div>
                      </div>

                      {/* ACCOUNT STATUS */}
                      <div className="rounded-xl border border-[#e3dfe8] bg-[#faf9fc] p-3">
                        <div className="mb-1 text-[9px] font-bold tracking-wider text-slate-400">
                          ACCOUNT STATUS
                        </div>

                        <div
                          className={`text-[12px] font-semibold ${
                            (selectedUser.IsActive ?? selectedUser.isActive)
                              ? "text-emerald-700"
                              : "text-rose-700"
                          }`}
                        >
                          ●{" "}
                          {(selectedUser.IsActive ?? selectedUser.isActive)
                            ? "Active"
                            : "Inactive"}
                        </div>
                      </div>

                      {/* PASSWORD */}
                      <div className="rounded-xl border border-[#e3dfe8] bg-[#faf9fc] p-3">
                        <div className="mb-1 text-[9px] font-bold tracking-wider text-slate-400">
                          PASSWORD
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type={showSelectedPassword ? "text" : "password"}
                            value={getSelectedPassword()}
                            readOnly
                            className="h-7 min-w-0 flex-1 border-0 bg-transparent text-[12px] font-semibold text-slate-800 outline-none"
                          />

                          <button
                            type="button"
                            onClick={() =>
                              setShowSelectedPassword((previous) => !previous)
                            }
                            className="shrink-0 rounded-lg border border-[#e3dfe8] bg-white px-2 py-1 text-[10px] font-semibold text-[#483f52] hover:bg-[#f4f1f7] cursor-pointer"
                            title={showSelectedPassword ? "Hide password" : "Show password"}
                          >
                            {showSelectedPassword ? "Hide" : "Show"}
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* ROLE */}
                  <div className="p-5">
                    <div className="mb-3 text-[10px] font-bold tracking-wider text-[#5c5266]">
                      ACCOUNT ROLE
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border border-[#e3dfe8] bg-[#faf9fc] p-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#483f52] text-[12px] font-bold text-white">
                        {getInitials(
                          selectedUser.RoleName ??
                            selectedUser.roleName ??
                            "R"
                        )}
                      </div>

                      <div>
                        <div className="text-[12px] font-bold text-slate-800">
                          {selectedUser.RoleName ??
                            selectedUser.roleName ??
                            "-"}
                        </div>

                        <div className="mt-0.5 text-[10px] text-slate-500">
                          Role assigned to this system user.
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}

            </div>
          </div>
        </>
      ) : (
        <div className="rounded-xl border border-[#e3dfe8] bg-white p-8 text-center text-[12px] text-slate-500 shadow-2xs">
          {canCreateUser
            ? "User list is hidden because you do not have View Users permission. You can still create a new user."
            : "You need View Users permission to see the user list and manage existing users."}
        </div>
      )}

      {/* =====================================================
          NEW / EDIT SIDE PANEL
      ====================================================== */}

      {showPanel && (
        <>
          {/* Overlay */}

          <div
            onClick={() =>
              !saving &&
              setShowPanel(false)
            }
            className="fixed inset-0 z-[90] bg-black/30"
          />

          {/* Panel */}

          <div className="fixed right-0 top-0 z-[100] flex h-screen w-full max-w-[390px] flex-col border-l border-[#e3dfe8] bg-white shadow-[-5px_0_20px_rgba(0,0,0,0.12)]">

            {/* PANEL HEADER */}

            <div className="flex items-center justify-between border-b border-[#e3dfe8] bg-[#faf9fc] p-4">
              <div>
                <div className="text-[14px] font-bold tracking-wide text-slate-800">
                  {editingUser
                    ? "EDIT USER"
                    : "NEW USER"}
                </div>

                <div className="mt-1 text-[10px] text-slate-500">
                  {editingUser
                    ? "Update user information"
                    : "Create a new system user"}
                </div>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  setShowPanel(false)
                }
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#e3dfe8] bg-white text-[19px] text-slate-600 hover:bg-[#f4f1f7] disabled:opacity-50 cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* FORM */}

            <form
              onSubmit={handleSave}
              className="flex min-h-0 flex-1 flex-col"
            >

              <div className="flex-1 overflow-y-auto p-4">

                {/* USERNAME */}

                <div className="mb-3">
                  <label className="mb-1 block text-[10px] font-bold text-[#5c5266]">
                    USERNAME{" "}
                    <span className="text-rose-600">
                      *
                    </span>
                  </label>

                  <input
                    type="text"
                    name="UserName"
                    value={formData.UserName}
                    onChange={handleChange}
                    placeholder="Enter username"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 outline-none focus:border-[#9d859c] focus:bg-white focus:ring-2 focus:ring-[#f4f1f7]"
                  />
                </div>

                {/* PASSWORD */}
                {editingUser ? (
                  <div className="mb-3">
                    <label className="mb-1 block text-[10px] font-bold text-[#5c5266]">
                      PASSWORD
                    </label>

                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        value="********"
                        readOnly
                        className="h-9 w-full rounded-lg border border-[#e3dfe8] bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          setNewPassword("");
                          setConfirmNewPassword("");
                          setShowPasswordModal(true);
                        }}
                        className="h-9 shrink-0 rounded-lg bg-[#483f52] px-3 text-[11px] font-semibold text-white hover:bg-[#5c5266] cursor-pointer"
                      >
                        Change Password
                      </button>
                    </div>

                    <div className="mt-1 text-[9px] text-slate-400">
                      Use Change Password to set a new password.
                    </div>
                  </div>
                ) : (
                  <div className="mb-3">
                    <label className="mb-1 block text-[10px] font-bold text-[#5c5266]">
                      PASSWORD
                      <span className="text-rose-600"> *</span>
                    </label>

                    <input
                      type="password"
                      name="Password"
                      value={formData.Password}
                      onChange={handleChange}
                      placeholder="Enter password"
                      className="h-9 w-full rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 outline-none focus:border-[#9d859c] focus:bg-white focus:ring-2 focus:ring-[#f4f1f7]"
                    />
                  </div>
                )}

                {/* EMAIL */}

                <div className="mb-3">
                  <label className="mb-1 block text-[10px] font-bold text-[#5c5266]">
                    EMAIL ADDRESS{" "}
                    <span className="text-rose-600">
                      *
                    </span>
                  </label>

                  <input
                    type="email"
                    name="EmailID"
                    value={formData.EmailID}
                    onChange={handleChange}
                    placeholder="Enter email address"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 outline-none focus:border-[#9d859c] focus:bg-white focus:ring-2 focus:ring-[#f4f1f7]"
                  />
                </div>

                {/* MOBILE */}

                <div className="mb-3">
                  <label className="mb-1 block text-[10px] font-bold text-[#5c5266]">
                    MOBILE NUMBER
                  </label>

                  <input
                    type="text"
                    name="Mobile"
                    value={formData.Mobile}
                    onChange={handleChange}
                    placeholder="Enter mobile number"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 outline-none focus:border-[#9d859c] focus:bg-white focus:ring-2 focus:ring-[#f4f1f7]"
                  />
                </div>

                {/* ROLE */}

                <div className="mb-3">
                  <label className="mb-1 block text-[10px] font-bold text-[#5c5266]">
                    ROLE{" "}
                    <span className="text-rose-600">
                      *
                    </span>
                  </label>

                  <select
                    name="RoleID"
                    value={formData.RoleID}
                    onChange={handleChange}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 outline-none focus:border-[#9d859c] focus:bg-white focus:ring-2 focus:ring-[#f4f1f7]"
                  >
                    <option value="">
                      Select Role
                    </option>

                    {roles.map((role) => (
                      <option
                        key={role.RoleID ?? role.roleID}
                        value={role.RoleID ?? role.roleID}
                      >
                        {role.RoleName ?? role.roleName}
                      </option>
                    ))}
                  </select>
                </div>

                {/* STATUS */}

                <div className="flex items-center justify-between rounded-xl border border-[#e3dfe8] bg-[#faf9fc] p-3">
                  <div>
                    <div className="text-[11px] font-semibold text-slate-800">
                      Account Status
                    </div>

                    <div className="mt-0.5 text-[9px] text-slate-500">
                      Allow this user to login
                    </div>
                  </div>

                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      name="IsActive"
                      checked={formData.IsActive}
                      onChange={handleChange}
                      className="peer sr-only"
                    />

                    <div className="h-5 w-9 rounded-full bg-slate-300 after:absolute after:left-[3px] after:top-[3px] after:h-3.5 after:w-3.5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-[#483f52] peer-checked:after:translate-x-[18px]" />
                  </label>
                </div>

              </div>

              {/* PANEL FOOTER */}

              <div className="flex justify-end gap-2 border-t border-[#e3dfe8] bg-[#faf9fc] p-3">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    setShowPanel(false)
                  }
                  className="h-9 rounded-lg border border-[#e3dfe8] bg-white px-4 text-[11px] font-semibold text-slate-700 hover:bg-[#f4f1f7] disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-lg bg-[#483f52] px-4 text-[11px] font-semibold text-white hover:bg-[#5c5266] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {saving
                    ? "Saving..."
                    : editingUser
                    ? "Save Changes"
                    : "Create User"}
                </button>
              </div>

            </form>
          </div>
        </>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#e3dfe8] bg-white shadow-xl">

            <div className="flex items-center justify-between border-b border-[#e3dfe8] bg-[#faf9fc] px-5 py-4">
              <h3 className="text-[15px] font-bold text-slate-800">
                Change Password
              </h3>

              <button
                type="button"
                disabled={passwordSaving}
                onClick={() => {
                  setShowPasswordModal(false);
                  setNewPassword("");
                  setConfirmNewPassword("");
                  setError("");
                }}
                className="text-[20px] text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 p-5">

              <div>
                <label className="mb-1 block text-[10px] font-bold text-[#5c5266]">
                  NEW PASSWORD
                </label>

                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-[#faf9fc] px-3 text-[12px] text-slate-800 outline-none focus:border-[#9d859c] focus:bg-white focus:ring-2 focus:ring-[#f4f1f7]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold text-[#5c5266]">
                  CONFIRM NEW PASSWORD
                </label>

                <input
                  type="password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-[#faf9fc] px-3 text-[12px] text-slate-800 outline-none focus:border-[#9d859c] focus:bg-white focus:ring-2 focus:ring-[#f4f1f7]"
                />
              </div>

            </div>

            <div className="flex justify-end gap-2 border-t border-[#e3dfe8] bg-[#faf9fc] px-5 py-4">

              <button
                type="button"
                disabled={passwordSaving}
                onClick={() => {
                  setShowPasswordModal(false);
                  setNewPassword("");
                  setConfirmNewPassword("");
                  setError("");
                }}
                className="h-9 rounded-lg border border-[#e3dfe8] bg-white px-4 text-[11px] font-semibold text-slate-700 hover:bg-[#f4f1f7] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={passwordSaving}
                onClick={handleChangePassword}
                className="h-9 rounded-lg bg-[#483f52] px-4 text-[11px] font-semibold text-white hover:bg-[#5c5266] disabled:opacity-50 cursor-pointer"
              >
                {passwordSaving ? "Updating..." : "Update Password"}
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default UserManagement;