
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ShieldCheck,
  Users,
  Search,
  Check,
  Save,
  RotateCcw,
  LockKeyhole,
  CircleCheck,
  ChevronDown,
  SlidersHorizontal,
    ShieldAlert,
  Plus,
} from "lucide-react";
import "./RolePermission.css";

const API = "https://localhost:44319/api/UserMaster";

const getToken = () =>
  localStorage.getItem("token") ||
  localStorage.getItem("Token") ||
  localStorage.getItem("authToken") ||
  "";

const getRoleName = () =>
  localStorage.getItem("RoleName") || "";

const isAdmin = () =>
  getRoleName().toLowerCase() === "admin";

const getHeaders = () => ({
  Authorization: `Bearer ${getToken()}`,
  "Content-Type": "application/json",
});

const getField = (obj, pascal, camel) =>
  obj?.[pascal] ?? obj?.[camel];

const getMessage = (data, fallback) =>
  getField(data, "Message", "message") || fallback;

export default function RolePermission() {
  const [users, setUsers] = useState([]);
  const [selectedUserID, setSelectedUserID] = useState("");
  const [permissions, setPermissions] = useState([]);
  const [permissionSearchResults, setPermissionSearchResults] = useState(null);
  const [originalPermissions, setOriginalPermissions] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [permissionSearch, setPermissionSearch] = useState("");
  const [activeModule, setActiveModule] = useState("All Modules");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const [showRoleModal, setShowRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [addingRole, setAddingRole] = useState(false);
  const noticeRef = useRef(null);
  const permissionSearchRequestRef = useRef(0);

useEffect(() => {
  if (notice) {
    noticeRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }
}, [notice]);


  const [canManageUsers, setCanManageUsers] = useState(false);

  const admin = isAdmin();
  const canManage = admin || canManageUsers;

  const selectedUser = users.find(
    (u) =>
      String(getField(u, "UserID", "userID")) ===
      String(selectedUserID)
  );

  const normalizePermissions = (rows = []) =>
    rows.map((p) => ({
      ...p,
      PermissionKey: getField(p, "PermissionKey", "permissionKey"),
      PermissionName: getField(p, "PermissionName", "permissionName"),
      ModuleName: getField(p, "ModuleName", "moduleName") || "Other",
      IsAllowed: Boolean(getField(p, "IsAllowed", "isAllowed")),
    }));


const loadUsers = async (searchText = "") => {
  setLoadingUsers(true);

  try {
    const params = new URLSearchParams({
      SearchText: searchText,
      PageNumber: "1",
      PageSize: "1000",
    });

    const response = await fetch(
      `${API}/GetUserList?${params.toString()}`,
      { headers: getHeaders() }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(getMessage(result, "Unable to load users."));
    }

    const responseData = getField(result, "Data", "data") || {};

    const rows = Array.isArray(responseData)
      ? responseData
      : getField(responseData, "Users", "users") || [];

    setUsers(rows);

    // Initial load par hi first user select hoga.
    // Search karte waqt selected user change nahi hoga.
    if (!selectedUserID && rows.length > 0) {
      setSelectedUserID(
        String(getField(rows[0], "UserID", "userID"))
      );
    }
  } catch (error) {
    setNotice({ type: "error", text: error.message });
  } finally {
    setLoadingUsers(false);
  }
};

  const loadPermissions = async (userID) => {
    if (!userID) return;

permissionSearchRequestRef.current += 1;
setPermissionSearchResults(null);
setLoadingPermissions(true);
setNotice(null);

    try {
      const response = await fetch(
        `${API}/GetUserPermissions?UserID=${encodeURIComponent(userID)}`,
        { headers: getHeaders() }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          getMessage(result, "Unable to load permissions.")
        );
      }

      const rows = normalizePermissions(
        getField(result, "Data", "data") || []
      );

      setPermissions(rows);
      setOriginalPermissions(rows.map((p) => ({ ...p })));
    } catch (error) {
      setPermissions([]);
      setOriginalPermissions([]);
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoadingPermissions(false);
    }
  };

  const loadMyPermissions = async () => {
    setLoadingPermissions(true);
    setNotice(null);

    try {
      const response = await fetch(`${API}/GetMyPermissions`, {
        headers: getHeaders(),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          getMessage(result, "Unable to load your permissions.")
        );
      }

      const rows = normalizePermissions(
        getField(result, "Data", "data") || []
      );

      setPermissions(rows);
      setOriginalPermissions(rows.map((p) => ({ ...p })));

      const managePermission = rows.find(
        (p) => p.PermissionKey === "User.ManagePermissions"
      );

      const hasManagePermission =
        managePermission?.IsAllowed === true;

      setCanManageUsers(hasManagePermission);

      if (hasManagePermission) {
        await loadUsers();
      }
    } catch (error) {
      setCanManageUsers(false);
      setPermissions([]);
      setOriginalPermissions([]);
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoadingPermissions(false);
    }
  };


const loadPermissionSearch = async (
  userID,
  searchText,
  moduleName
) => {
  const requestId = ++permissionSearchRequestRef.current;

  try {
    const params = new URLSearchParams({
      SearchText: searchText,
      ModuleName: moduleName === "All Modules" ? "" : moduleName,
    });

    const endpoint = canManage
      ? `${API}/GetUserPermissions?UserID=${encodeURIComponent(userID)}&${params.toString()}`
      : `${API}/GetMyPermissions?${params.toString()}`;

    const response = await fetch(endpoint, {
      headers: getHeaders(),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        getMessage(result, "Unable to search permissions.")
      );
    }

    if (requestId !== permissionSearchRequestRef.current) return;

    const rows = normalizePermissions(
      getField(result, "Data", "data") || []
    );

    setPermissionSearchResults(rows);
  } catch (error) {
    if (requestId !== permissionSearchRequestRef.current) return;

    setPermissionSearchResults([]);
    setNotice({ type: "error", text: error.message });
  }
};


  useEffect(() => {
    if (admin) {
      loadUsers();
    } else {
      loadMyPermissions();
    }
  }, []);

  useEffect(() => {
    if (canManage && selectedUserID) {
      loadPermissions(selectedUserID);
    }
  }, [canManage, selectedUserID]);

  useEffect(() => {
   if (!permissionSearch.trim() && activeModule === "All Modules") {
  permissionSearchRequestRef.current += 1;
  setPermissionSearchResults(null);
  return;
}

  if (canManage && !selectedUserID) return;

  const timer = setTimeout(() => {
    loadPermissionSearch(
      selectedUserID,
      permissionSearch.trim(),
      activeModule
    );
  }, 300);

  return () => clearTimeout(timer);
}, [
  permissionSearch,
  activeModule,
  canManage,
  selectedUserID,
]);

  const modules = useMemo(
    () => [
      "All Modules",
      ...new Set(
        permissions
          .map((p) => p.ModuleName)
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b))
      ),
    ],
    [permissions]
  );

const filteredUsers = users;

const filteredPermissions = (
  permissionSearchResults !== null
    ? permissionSearchResults
    : permissions
).map((p) => {
  const currentPermission = permissions.find(
    (item) => item.PermissionKey === p.PermissionKey
  );

  return currentPermission
    ? { ...p, IsAllowed: currentPermission.IsAllowed }
    : p;
});

  const groupedPermissions = filteredPermissions.reduce((groups, p) => {
    if (!groups[p.ModuleName]) groups[p.ModuleName] = [];
    groups[p.ModuleName].push(p);
    return groups;
  }, {});

  const allowedCount = permissions.filter((p) => p.IsAllowed).length;

  const changedCount = permissions.filter((p) => {
    const original = originalPermissions.find(
      (o) => o.PermissionKey === p.PermissionKey
    );

    return original && original.IsAllowed !== p.IsAllowed;
  }).length;

  const togglePermission = (key) => {
    if (!canManage) return;

    setPermissions((current) =>
      current.map((p) =>
        p.PermissionKey === key
          ? { ...p, IsAllowed: !p.IsAllowed }
          : p
      )
    );
  };

  const toggleModule = (moduleName, enabled) => {
    if (!canManage) return;

    setPermissions((current) =>
      current.map((p) =>
        p.ModuleName === moduleName
          ? { ...p, IsAllowed: enabled }
          : p
      )
    );
  };

  const resetChanges = () => {
    if (!canManage) return;

    setPermissions(originalPermissions.map((p) => ({ ...p })));
    setNotice(null);
  };

  const savePermissions = async () => {
    if (!canManage) return;
    if (!selectedUserID || saving || changedCount === 0) return;

    setSaving(true);
    setNotice(null);

    try {
      const response = await fetch(`${API}/UpdateUserPermissions`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({
          UserID: Number(selectedUserID),
          PermissionKeys: permissions
            .filter((p) => p.IsAllowed)
            .map((p) => p.PermissionKey),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          getMessage(result, "Unable to save permissions.")
        );
      }

      const updated = permissions.map((p) => ({ ...p }));

      setPermissions(updated);
      setOriginalPermissions(updated.map((p) => ({ ...p })));

      setNotice({
        type: "success",
        text: getMessage(result, "Permissions saved successfully."),
      });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  };


  const addNewRole = async () => {
  const roleName = newRoleName.trim();

  if (!roleName || addingRole) return;

  setAddingRole(true);
  setNotice(null);

  try {
    const response = await fetch(`${API}/AddRole`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        RoleName: roleName,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(getMessage(result, "Unable to create role."));
    }

    setNewRoleName("");
    setShowRoleModal(false);

    setNotice({
      type: "success",
      text: getMessage(result, "Role created successfully."),
    });
  } catch (error) {
    setNotice({
      type: "error",
      text: error.message,
    });
  } finally {
    setAddingRole(false);
  }
};


  return (
    <main className="rp-page">
      <header className="rp-header">
        <div className="rp-heading">
          <div className="rp-heading-icon">
            <ShieldCheck size={25} />
          </div>

          <div>
            <div className="rp-eyebrow">ACCESS CONTROL CENTER</div>
            <h1>Role & Permission</h1>
            <p>Manage individual user access across application modules.</p>
          </div>
        </div>
          
         {canManage && (
  <button
    type="button"
    className="rp-add-role-btn"
    onClick={() => setShowRoleModal(true)}
  >
    <Plus size={16} />
    Add New Role
  </button>
)}

        <div className="rp-secure-label">
          <LockKeyhole size={15} />
          {!canManage
            ? "Read-only access"
            : admin
              ? "Admin workspace"
              : "Permission manager"}
        </div>
      </header>

      <section className="rp-summary">
        <div className="rp-summary-card rp-summary-dark">
          <div className="rp-summary-top">
            <span>Selected account</span>
            <Users size={18} />
          </div>

          <strong className="rp-summary-value">
            {canManage
              ? selectedUser
                ? getField(selectedUser, "UserName", "userName")
                : "No user selected"
              : "My permissions"}
          </strong>

          <span className="rp-summary-note">
            {canManage
              ? selectedUser
                ? getField(selectedUser, "RoleName", "roleName") || "Role not available"
                : "Choose an account below"
              : "Your assigned access"}
          </span>
        </div>

        <div className="rp-summary-card">
          <div className="rp-summary-top">
            <span>Available permissions</span>
            <SlidersHorizontal size={18} />
          </div>

          <strong className="rp-summary-value">{permissions.length}</strong>
          <span className="rp-summary-note">Active permission definitions</span>
        </div>

        <div className="rp-summary-card">
          <div className="rp-summary-top">
            <span>Access enabled</span>
            <CircleCheck size={18} />
          </div>

          <strong className="rp-summary-value">
            {allowedCount}
            <small> / {permissions.length}</small>
          </strong>

          <span className="rp-summary-note">Permissions currently allowed</span>
        </div>
      </section>

      {notice && (
  <div
    ref={noticeRef}
    className={`rp-notice rp-notice-${notice.type}`}
    role="status"
  >
          {notice.type === "success" ? (
            <Check size={17} />
          ) : (
            <ShieldAlert size={17} />
          )}

          <span>{notice.text}</span>

          <button
            type="button"
            className="rp-notice-close"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <section className={`rp-workspace ${!canManage ? "rp-readonly-workspace" : ""}`}>
        {canManage && (
          <aside className="rp-user-panel">
            <div className="rp-panel-title">
              <div>
                <h2>Team members</h2>
                <p>Select an account to configure access.</p>
              </div>

              <span className="rp-count">{users.length}</span>
            </div>

            <div className="rp-search rp-user-search">
              <Search size={17} />
              <input
                value={userSearch}
                onChange={(e) => {
  const value = e.target.value;
  setUserSearch(value);
  loadUsers(value);
}}
                placeholder="Search users..."
              />
            </div>

            <div className="rp-user-list">
              {loadingUsers ? (
                <div className="rp-empty">Loading users...</div>
              ) : filteredUsers.length === 0 ? (
                <div className="rp-empty">No matching users found.</div>
              ) : (
                filteredUsers.map((u) => {
                  const id = getField(u, "UserID", "userID");
                  const name =
                    getField(u, "UserName", "userName") || "Unnamed user";
                  const role =
                    getField(u, "RoleName", "roleName") || "No role assigned";
                  const isSelected = String(id) === String(selectedUserID);

                  return (
                    <button
                      type="button"
                      key={id}
                      className={`rp-user-item ${isSelected ? "selected" : ""}`}
                      onClick={() => setSelectedUserID(String(id))}
                    >
                      <span className="rp-avatar">
                        {String(name).trim().charAt(0).toUpperCase()}
                      </span>

                      <span className="rp-user-copy">
                        <strong>{name}</strong>
                        <small>{role}</small>
                      </span>

                      {isSelected && (
                        <Check size={17} className="rp-user-check" />
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div className="rp-sidebar-foot">
              <LockKeyhole size={15} />
              Changes apply to the selected user only.
            </div>
          </aside>
        )}

        <section className="rp-permission-panel">
          <div className="rp-permission-heading">
            <div>
              <div className="rp-eyebrow">PERMISSION CONFIGURATION</div>

              <h2>
                {canManage
                  ? selectedUser
                    ? getField(selectedUser, "UserName", "userName")
                    : "User permissions"
                  : "My permissions"}
              </h2>

              <p>
                {canManage
                  ? "Choose which actions this user is allowed to perform."
                  : "View your assigned permissions. These settings are read-only."}
              </p>
            </div>

            <div className="rp-unsaved">
              <span className={changedCount ? "rp-unsaved-dot" : "rp-saved-dot"} />

              {!canManage
                ? "Read-only view"
                : changedCount
                  ? `${changedCount} unsaved change${changedCount === 1 ? "" : "s"}`
                  : "All changes saved"}
            </div>
          </div>

          <div className="rp-toolbar">
            <div className="rp-tabs">
              {modules.map((module) => (
                <button
                  type="button"
                  key={module}
                  className={activeModule === module ? "active" : ""}
                  onClick={() => setActiveModule(module)}
                >
                  {module}
                </button>
              ))}
            </div>

            <div className="rp-search rp-permission-search">
              <Search size={16} />
              <input
                value={permissionSearch}
                onChange={(e) => setPermissionSearch(e.target.value)}
                placeholder="Find a permission..."
              />
            </div>
          </div>

          {loadingPermissions ? (
            <div className="rp-loading">
              <span className="rp-loader" />
              Loading permissions...
            </div>
          ) : permissions.length === 0 ? (
            <div className="rp-empty rp-permission-empty">
              {canManage
                ? selectedUserID
                  ? "No permissions were returned for this account."
                  : "Select a user to view permissions."
                : "No permissions were returned for your account."}
            </div>
          ) : filteredPermissions.length === 0 ? (
            <div className="rp-empty rp-permission-empty">
              No permissions match your search.
            </div>
          ) : (
            <div className="rp-module-list">
              {Object.entries(groupedPermissions).map(([moduleName, rows]) => {
                const enabled = rows.filter((p) => p.IsAllowed).length;
                const allEnabled = enabled === rows.length;

                return (
                  <section className="rp-module-card" key={moduleName}>
                    <div className="rp-module-heading">
                      <div className="rp-module-name">
                        <span className="rp-module-mark">
                          <ShieldCheck size={18} />
                        </span>

                        <div>
                          <h3>{moduleName}</h3>
                          <p>{enabled} of {rows.length} permissions enabled</p>
                        </div>
                      </div>

                      {canManage && (
                        <button
                          type="button"
                          className="rp-module-toggle"
                          onClick={() => toggleModule(moduleName, !allEnabled)}
                          disabled={loadingPermissions || saving}
                        >
                          {allEnabled ? "Disable all" : "Enable all"}

                          <ChevronDown
                            size={15}
                            className={allEnabled ? "rp-chevron-on" : ""}
                          />
                        </button>
                      )}
                    </div>

                    <div className="rp-permission-list">
                      {rows.map((p) => (
                        <label
                          className={`rp-permission-row ${p.IsAllowed ? "is-enabled" : ""}`}
                          key={p.PermissionKey}
                        >
                          <span className="rp-permission-copy">
                            <strong>{p.PermissionName || p.PermissionKey}</strong>
                            <small>{p.PermissionKey}</small>
                          </span>

                          <span className="rp-access-control">
                            <span className={`rp-access-label ${p.IsAllowed ? "allowed" : ""}`}>
                              {p.IsAllowed ? "Allowed" : "Restricted"}
                            </span>

                            <input
                              type="checkbox"
                              checked={p.IsAllowed}
                              onChange={() => togglePermission(p.PermissionKey)}
                              disabled={!canManage || saving || loadingPermissions}
                              aria-label={`Allow ${p.PermissionName || p.PermissionKey}`}
                            />

                            <span className="rp-switch" />
                          </span>
                        </label>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          <footer className="rp-footer">
            <div className="rp-footer-info">
              <LockKeyhole size={16} />
              <span>Only explicitly enabled permissions are granted.</span>
            </div>

            {canManage && (
              <div className="rp-footer-actions">
                <button
                  type="button"
                  className="rp-reset-btn"
                  onClick={resetChanges}
                  disabled={!changedCount || saving}
                >
                  <RotateCcw size={16} />
                  Reset
                </button>

                <button
                  type="button"
                  className="rp-save-btn"
                  onClick={savePermissions}
                  disabled={!changedCount || saving || loadingPermissions}
                >
                  {saving ? (
                    <span className="rp-loader rp-loader-light" />
                  ) : (
                    <Save size={17} />
                  )}

                  {saving ? "Saving..." : "Save permissions"}
                </button>
              </div>
            )}
          </footer>
        </section>
      </section>

      {showRoleModal && (
  <div className="rp-modal-overlay">
    <div className="rp-role-modal">
      <div className="rp-role-modal-header">
        <h3>Create New Role</h3>
        <button
          type="button"
          className="rp-modal-close"
          onClick={() => {
            setShowRoleModal(false);
            setNewRoleName("");
          }}
        >
          ×
        </button>
      </div>

      <div className="rp-role-modal-body">
        <label htmlFor="newRoleName">Role Name</label>
        <input
          id="newRoleName"
          type="text"
          placeholder="Enter role name"
          value={newRoleName}
          onChange={(e) => setNewRoleName(e.target.value)}
          maxLength={100}
          autoFocus
        />
      </div>

      <div className="rp-role-modal-footer">
        <button
          type="button"
          className="rp-modal-cancel"
          onClick={() => {
            setShowRoleModal(false);
            setNewRoleName("");
          }}
          disabled={addingRole}
        >
          Cancel
        </button>

        <button
          type="button"
          className="rp-modal-create"
          onClick={addNewRole}
          disabled={addingRole || !newRoleName.trim()}
        >
          {addingRole ? "Creating..." : "Create Role"}
        </button>
      </div>
    </div>
  </div>
)}
    </main>
  );
}
