import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  FileText,
  History,
  Mail,
  Phone,
  Plus,
  Save,
  Search,
  Trash2,
  UserRound,
  Users,
  X,
  Building2,
  AlertCircle,
  CheckCircle,
  Upload,
  Download,
  Eye,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";

const API_BASE_URL = "https://localhost:44319/api/Ticket";
const ATTACHMENT_API_URL = "https://localhost:44319/api/TicketAttachment";

/* =========================================================
   HELPERS
========================================================= */

const getValue = (obj, pascalName, camelName) =>
  obj?.[pascalName] ?? obj?.[camelName] ?? "";

const inputClass =
  "w-full h-9 rounded-lg border border-slate-300 bg-white px-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200 transition";

const textareaClass =
  "w-full rounded-lg border border-slate-300 bg-white p-2.5 text-[13px] text-slate-800 placeholder:text-slate-400 focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200 transition";

const emptyForm = {
  TicketID: 0,
  TicketNo: "",
  Title: "",
  Description: "",
  CategoryID: "",
  CategoryName: "",
  Priority: "",
  CreatedDate: "",
  SLADueDate: "",
  Status: "Open",
  AssignedTo: "",
  AssignedToName: "",
  CreatedBy: "",
  CreatedByName: "",
  AssignedDate: "",
  ResolvedDate: "",
  ClosedDate: "",

  CompanyName: "",
  ContactPerson: "",
  ContactNo: "",
  EmailID: "",

  StartDate: "",
  EndDate: "",

  Problem: "",
  Remarks: "",
  OtherRemarks: "",

  AssignBy: "",
  AssignByName: "",
};

const priorityOptions = ["Low", "Medium", "High", "Critical"];

const statusOptions = ["Open", "In Progress", "Resolved", "Closed"];

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function TicketMaster() {
  const token = localStorage.getItem("token");

  const currentUsername =
    localStorage.getItem("username") ||
    localStorage.getItem("UserName") ||
    "User";

  const roleName =
    localStorage.getItem("RoleName") ||
    localStorage.getItem("roleName") ||
    "User";

  const currentUserId =
    localStorage.getItem("UserID") ||
    localStorage.getItem("userID") ||
    localStorage.getItem("CreatedBy") ||
    "";

  const [page, setPage] = useState("list");
  const [formMode, setFormMode] = useState("new");

  const [tickets, setTickets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [history, setHistory] = useState([]);
  const [commentHistory, setCommentHistory] = useState([]);
  const [assignmentHistory, setAssignmentHistory] = useState([]);
  const [originalAssignedTo, setOriginalAssignedTo] = useState("");
  const [formData, setFormData] = useState(emptyForm);

  // Custom Popup States (Delete & Reassign)
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => clearInterval(timer);
  }, []);

  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [assignedFilter, setAssignedFilter] = useState("");
  const [fromDateFilter, setFromDateFilter] = useState("");
  const [toDateFilter, setToDateFilter] = useState("");

  const [pageNumber, setPageNumber] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveLockRef = useRef(false);
  const createDoneRef = useRef(false);
  const originalStatusRef = useRef("");
  const [historyLoading, setHistoryLoading] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [mailSending, setMailSending] = useState(false);
  const [emailToast, setEmailToast] = useState(null);
  const emailToastTimerRef = useRef(null);
  const [priorityHistory, setPriorityHistory] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");
  const [previewImage, setPreviewImage] = useState(null);
  const fileInputRef = useRef(null);
  const previewUrlsRef = useRef([]);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const errorRef = useRef(null);
  const messageRef = useRef(null);
  const attachmentErrorRef = useRef(null);

  const [permissions, setPermissions] = useState([]);
  const [permissionLoading, setPermissionLoading] = useState(true);

  const canAssignTicket =
    roleName.trim().toLowerCase() === "admin" ||
    permissions.includes("Ticket.Assign");

  const canChangeStatus =
    roleName?.trim().toLowerCase() === "admin" ||
    permissions.includes("Ticket.ChangeStatus");

  const canEditTicket =
    roleName?.trim().toLowerCase() === "admin" ||
    permissions.includes("Ticket.Edit");

  const canAddComment =
    roleName?.trim().toLowerCase() === "admin" ||
    permissions.includes("Ticket.AddComment");

  const canViewHistory =
    roleName?.trim().toLowerCase() === "admin" ||
    permissions.includes("Ticket.ViewHistory");

  const canCreateTicket =
    roleName?.trim().toLowerCase() === "admin" ||
    permissions.includes("Ticket.Create");

  useEffect(() => {
    const target =
      errorRef.current ||
      messageRef.current ||
      attachmentErrorRef.current;

    if (target) {
      target.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [error, message, attachmentError]);

  const [supportExecutives, setSupportExecutives] = useState([]);
  const [commentText, setCommentText] = useState("");

  /* =======================================================
     AUTH HEADER
  ======================================================= */

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const showEmailToast = (type, text) => {
    setEmailToast({ type, text });

    if (emailToastTimerRef.current) {
      clearTimeout(emailToastTimerRef.current);
    }

    emailToastTimerRef.current = setTimeout(() => {
      setEmailToast(null);
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (emailToastTimerRef.current) {
        clearTimeout(emailToastTimerRef.current);
      }
    };
  }, []);

  const handleSendMail = async () => {
    if (!formData.EmailID?.trim()) {
      setError("Email ID is required.");
      return;
    }

    if (!formData.TicketID) {
      setError("Please save the ticket before sending email.");
      return;
    }

    try {
      setMailSending(true);
      setError("");
      setMessage("");

      const query =
        `TicketID=${encodeURIComponent(formData.TicketID)}` +
        `&ToEmail=${encodeURIComponent(formData.EmailID.trim())}`;

      const response = await fetch(
        `${API_BASE_URL}/SendTicketMail?${query}`,
        {
          method: "POST",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message || result?.message || "Unable to send mail."
        );
      }

      showEmailToast(
        "success",
        result?.Message || result?.message || "Mail sent successfully."
      );
    } catch (err) {
      showEmailToast("error", err.message || "Unable to send mail.");
    } finally {
      setMailSending(false);
    }
  };

  /* =======================================================
     LOAD TICKETS
  ======================================================= */

  const loadTickets = async (requestedPage = pageNumber) => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (searchText.trim()) {
        params.set("ticketNo", searchText.trim());
      }
      if (statusFilter) {
        params.set("status", statusFilter);
      }
      if (priorityFilter) {
        params.set("priority", priorityFilter);
      }
      if (categoryFilter) {
        params.set("categoryID", categoryFilter);
      }
      if (assignedFilter) {
        params.set("assignedTo", assignedFilter);
      }
      if (fromDateFilter) {
        params.set("fromDate", fromDateFilter);
      }
      if (toDateFilter) {
        params.set("toDate", toDateFilter);
      }

      params.set("pageNumber", String(requestedPage));
      params.set("pageSize", String(pageSize));

      const response = await fetch(
        `${API_BASE_URL}/GetTicketListPaged?${params.toString()}`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message || result?.message || "Unable to load tickets."
        );
      }

      const data = result?.Data ?? result?.data ?? [];

      setTickets(Array.isArray(data) ? data : []);
      setTotalRecords(
        Number(result?.TotalRecords ?? result?.totalRecords ?? 0)
      );
      setTotalPages(
        Number(result?.TotalPages ?? result?.totalPages ?? 0)
      );
    } catch (err) {
      setError(err.message || "Unable to load tickets.");
      setTickets([]);
      setTotalRecords(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     LOAD CATEGORIES
  ======================================================= */

  const loadCategories = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/GetCategories`, {
        method: "GET",
        headers: authHeaders,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to load categories."
        );
      }

      const data = result?.Data ?? result?.data ?? [];
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Category API:", err);
    }
  };

  /* =======================================================
     LOAD HISTORY
  ======================================================= */

  const loadTicketHistory = async (ticketID) => {
    if (!ticketID) {
      setHistory([]);
      return;
    }

    try {
      setHistoryLoading(true);

      const response = await fetch(
        `${API_BASE_URL}/GetTicketHistory?TicketID=${ticketID}`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to load ticket history."
        );
      }

      const data = result?.Data ?? result?.data ?? [];
      setHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("History API:", err);
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadTicketAssignmentHistory = async (ticketID) => {
    if (!ticketID) {
      setAssignmentHistory([]);
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/GetTicketAssignmentHistory?TicketID=${ticketID}`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Failed to load assignment history."
        );
      }

      setAssignmentHistory(result?.Data || result?.data || []);
    } catch (error) {
      console.error("Assignment History Error:", error);
      setAssignmentHistory([]);
    }
  };

  const loadTicketPriorityHistory = async (ticketID) => {
    if (!ticketID) {
      setPriorityHistory([]);
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/GetTicketPriorityHistory?TicketID=${ticketID}`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Failed to load priority history."
        );
      }

      setPriorityHistory(result?.Data || result?.data || []);
    } catch (error) {
      console.error("Priority History Error:", error);
      setPriorityHistory([]);
    }
  };

  const loadTicketCommentHistory = async (ticketID) => {
    if (!ticketID) {
      setCommentHistory([]);
      setCommentText("");
      return;
    }

    const storageKey = `ticketLastComment_${currentUserId}_${ticketID}`;
    const lastSavedComment = localStorage.getItem(storageKey) || "";
    setCommentText(lastSavedComment);

    try {
      const response = await fetch(
        `${API_BASE_URL}/GetTicketCommentHistory?TicketID=${ticketID}`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Failed to load comment history."
        );
      }

      const data = result?.Data ?? result?.data ?? [];
      const comments = Array.isArray(data) ? data : [];
      setCommentHistory(comments);

      if (comments.length > 0) {
        const latestComment = comments[comments.length - 1];
        const latestCommentText =
          getValue(latestComment, "Comment", "comment") || "";
        setCommentText(latestCommentText);
        localStorage.setItem(storageKey, latestCommentText);
      }
    } catch (error) {
      console.error("Comment History Error:", error);
      setCommentHistory([]);
    }
  };

  /* =======================================================
     LOAD TICKET BY ID
  ======================================================= */

  const loadTicketById = async (ticketID) => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/GetTicketByID?TicketID=${ticketID}`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message || result?.message || "Unable to load ticket."
        );
      }

      const ticket = result?.Data ?? result?.data;

      if (!ticket) {
        throw new Error("Ticket data not found.");
      }

      const mapped = mapTicketToForm(ticket);

      setFormData(mapped);
      originalStatusRef.current = mapped.Status || "";
      setOriginalAssignedTo(
        getValue(ticket, "AssignedTo", "assignedTo") || ""
      );
      setFormMode("edit");
      setPage("form");

      await loadTicketHistory(ticketID);
      await loadTicketAssignmentHistory(ticketID);
      await loadTicketPriorityHistory(ticketID);
      await loadTicketCommentHistory(ticketID);
      await loadAttachments(ticketID);
    } catch (err) {
      setError(err.message || "Unable to load ticket.");
    } finally {
      setLoading(false);
    }
  };

  /* =======================================================
     LOAD ATTACHMENTS
  ======================================================= */

  const clearAttachmentPreviewUrls = () => {
    previewUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore cleanup errors.
      }
    });
    previewUrlsRef.current = [];
  };

  const loadAttachments = async (ticketID) => {
    clearAttachmentPreviewUrls();
    setAttachments([]);
    setAttachmentError("");

    if (!ticketID) return;

    try {
      setAttachmentLoading(true);

      const response = await fetch(
        `${ATTACHMENT_API_URL}/GetFiles?TicketID=${encodeURIComponent(ticketID)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to load attachments."
        );
      }

      const files = Array.isArray(result?.Data ?? result?.data)
        ? result?.Data ?? result?.data
        : [];

      const prepared = await Promise.all(
        files.map(async (file) => {
          if (!file.IsImage && !file.isImage) {
            return file;
          }

          try {
            const storedFileName =
              file.StoredFileName ?? file.storedFileName;

            const previewResponse = await fetch(
              `${ATTACHMENT_API_URL}/Download?TicketID=${encodeURIComponent(ticketID)}&fileName=${encodeURIComponent(storedFileName)}`,
              {
                method: "GET",
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );

            if (!previewResponse.ok) {
              return file;
            }

            const blob = await previewResponse.blob();
            const previewUrl = URL.createObjectURL(blob);
            previewUrlsRef.current.push(previewUrl);

            return {
              ...file,
              previewUrl,
            };
          } catch {
            return file;
          }
        })
      );

      setAttachments(prepared);
    } catch (err) {
      setAttachmentError(
        err.message || "Unable to load attachments."
      );
    } finally {
      setAttachmentLoading(false);
    }
  };

  const handleAttachmentUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (formMode === "new" || !formData.TicketID) {
      setAttachmentError(
        "Please save the ticket first, then upload files."
      );
      event.target.value = "";
      return;
    }

    try {
      setUploadingFile(true);
      setAttachmentError("");
      setMessage("");

      const formDataUpload = new FormData();
      formDataUpload.append("TicketID", String(formData.TicketID));
      formDataUpload.append("file", file);

      const response = await fetch(`${ATTACHMENT_API_URL}/Upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formDataUpload,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message || result?.message || "Unable to upload file."
        );
      }

      setMessage("File uploaded successfully.");
      await loadAttachments(formData.TicketID);
    } catch (err) {
      setAttachmentError(err.message || "Unable to upload file.");
    } finally {
      setUploadingFile(false);
      event.target.value = "";
    }
  };

  const handleAttachmentDownload = async (file) => {
    try {
      const storedFileName =
        file.StoredFileName ?? file.storedFileName;
      const displayName =
        file.FileName ?? file.fileName ?? storedFileName;

      const response = await fetch(
        `${ATTACHMENT_API_URL}/Download?TicketID=${encodeURIComponent(formData.TicketID)}&fileName=${encodeURIComponent(storedFileName)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to download file.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = displayName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setAttachmentError(err.message || "Unable to download file.");
    }
  };

  const handleAttachmentPreview = async (file) => {
    try {
      const existingPreview = file.previewUrl ?? file.PreviewUrl;

      if (existingPreview) {
        setPreviewImage({
          url: existingPreview,
          name: file.FileName ?? file.fileName ?? "Attachment",
        });
        return;
      }

      const storedFileName =
        file.StoredFileName ?? file.storedFileName;

      const response = await fetch(
        `${ATTACHMENT_API_URL}/Download?TicketID=${encodeURIComponent(formData.TicketID)}&fileName=${encodeURIComponent(storedFileName)}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to preview file.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      previewUrlsRef.current.push(url);

      setPreviewImage({
        url,
        name: file.FileName ?? file.fileName ?? "Attachment",
      });
    } catch (err) {
      setAttachmentError(err.message || "Unable to preview file.");
    }
  };

  const handleAttachmentDelete = async (file) => {
    const displayName = file.FileName ?? file.fileName ?? "this file";

    if (!window.confirm(`Delete attachment "${displayName}"?`)) {
      return;
    }

    try {
      setAttachmentLoading(true);
      setAttachmentError("");

      const storedFileName =
        file.StoredFileName ?? file.storedFileName;

      const response = await fetch(
        `${ATTACHMENT_API_URL}/Delete?TicketID=${encodeURIComponent(formData.TicketID)}&fileName=${encodeURIComponent(storedFileName)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to delete attachment."
        );
      }

      setMessage("Attachment deleted successfully.");
      await loadAttachments(formData.TicketID);
    } catch (err) {
      setAttachmentError(
        err.message || "Unable to delete attachment."
      );
    } finally {
      setAttachmentLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      clearAttachmentPreviewUrls();
    };
  }, []);

  /* =======================================================
     INITIAL LOAD
  ======================================================= */

  useEffect(() => {
    const loadPermissions = async () => {
      if (!token) {
        setPermissions([]);
        setPermissionLoading(false);
        return;
      }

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
          throw new Error("Unable to load permissions.");
        }

        const result = await response.json();
        const permissionList = result?.Data ?? result?.data ?? [];

        const allowedPermissions = permissionList
          .filter((permission) => {
            const isAllowed =
              permission.isAllowed ?? permission.IsAllowed;
            return isAllowed === true || isAllowed === 1;
          })
          .map(
            (permission) =>
              permission.permissionKey ?? permission.PermissionKey
          )
          .filter(Boolean);

        setPermissions(allowedPermissions);
      } catch (err) {
        console.error("Permission loading error:", err);
        setPermissions([]);
      } finally {
        setPermissionLoading(false);
      }
    };

    loadPermissions();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    loadCategories();
    loadSupportExecutives();
  }, []);

  useEffect(() => {
    if (!token || page !== "list") return;
    loadTickets(pageNumber);
  }, [
    token,
    page,
    pageNumber,
    pageSize,
    searchText,
    statusFilter,
    priorityFilter,
    categoryFilter,
    assignedFilter,
    fromDateFilter,
    toDateFilter,
  ]);

  const loadSupportExecutives = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/GetSupportExecutives`,
        {
          method: "GET",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to load support executives."
        );
      }

      const data = result?.Data ?? result?.data ?? [];
      setSupportExecutives(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Support Executive API:", err);
      setSupportExecutives([]);
    }
  };

  /* =======================================================
     MAP API TICKET TO FORM
  ======================================================= */

  const mapTicketToForm = (ticket) => ({
    TicketID: getValue(ticket, "TicketID", "ticketID"),
    TicketNo: getValue(ticket, "TicketNo", "ticketNo"),
    Title: getValue(ticket, "Title", "title"),
    Description: getValue(ticket, "Description", "description"),
    CategoryID: getValue(ticket, "CategoryID", "categoryID"),
    CategoryName: getValue(ticket, "CategoryName", "categoryName"),
    Priority: getValue(ticket, "Priority", "priority"),
    CreatedDate: getValue(ticket, "CreatedDate", "createdDate"),
    SLADueDate: getValue(ticket, "SLADueDate", "slaDueDate") || "",
    Status: getValue(ticket, "Status", "status") || "Open",
    AssignedTo: getValue(ticket, "AssignedTo", "assignedTo"),
    AssignedToName: getValue(
      ticket,
      "AssignedToName",
      "assignedToName"
    ),
    CreatedBy: getValue(ticket, "CreatedBy", "createdBy"),
    CreatedByName: getValue(
      ticket,
      "CreatedByName",
      "createdByName"
    ),
    AssignedDate: getValue(ticket, "AssignedDate", "assignedDate"),
    ResolvedDate: getValue(ticket, "ResolvedDate", "resolvedDate"),
    ClosedDate: getValue(ticket, "ClosedDate", "closedDate"),
    CompanyName: getValue(ticket, "CompanyName", "companyName"),
    ContactPerson: getValue(
      ticket,
      "ContactPerson",
      "contactPerson"
    ),
    ContactNo: getValue(ticket, "ContactNo", "contactNo"),
    EmailID: getValue(ticket, "EmailID", "emailID"),
    StartDate: getValue(ticket, "StartDate", "startDate"),
    EndDate: getValue(ticket, "EndDate", "endDate"),
    Problem: getValue(ticket, "Problem", "problem"),
    Remarks: getValue(ticket, "Remarks", "remarks"),
    OtherRemarks: getValue(
      ticket,
      "OtherRemarks",
      "otherRemarks"
    ),
    AssignBy: getValue(ticket, "AssignBy", "assignBy"),
    AssignByName: getValue(ticket, "AssignByName", "assignByName"),
  });

  /* =======================================================
     NEW TICKET
  ======================================================= */

  const openNewTicket = () => {
    createDoneRef.current = false;
    setMessage("");
    setError("");
    setHistory([]);
    setCommentHistory([]);
    setCommentText("");
    setOriginalAssignedTo("");
    clearAttachmentPreviewUrls();
    setAttachments([]);
    setAttachmentError("");
    setPriorityHistory([]);

    setFormData({
      ...emptyForm,
      TicketID: 0,
      TicketNo: "",
      CreatedDate: getTodayInputDate(),
      Status: "Open",
      CreatedBy: currentUserId,
      CreatedByName: currentUsername,
      AssignBy: currentUserId,
      AssignByName: "",
    });

    setFormMode("new");
    setPage("form");
  };

  /* =======================================================
     HANDLE INPUT
  ======================================================= */

  const handleChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  /* =======================================================
     SAVE / UPDATE
  ======================================================= */

  const handleSave = async () => {
    if (saveLockRef.current) return;
    if (formMode === "new" && createDoneRef.current) return;

    saveLockRef.current = true;
    setSaving(true);
    let savedComment = "";

    try {
      setError("");
      setMessage("");

      const hasCommentToSave = Boolean(commentText.trim());

      if (hasCommentToSave && !canAddComment) {
        throw new Error(
          "You do not have permission to add comments."
        );
      }

      if (!formData.Title?.trim()) {
        setError("Title is required.");
        return;
      }

      if (!formData.CategoryID) {
        setError("Category is required.");
        return;
      }

      if (!formData.Priority) {
        setError("Priority is required.");
        return;
      }

      const createdBy = Number(formData.CreatedBy || currentUserId);

      if (formMode === "new" && createdBy <= 0) {
        setError(
          "Logged-in UserID is not available. Please make sure Login stores UserID in localStorage."
        );
        return;
      }

      let result = {};
      let createdTicketID = null;
      let isStatusChanged = false;

      if (formMode === "new") {
        const payload = {
          Title: formData.Title,
          Description: formData.Description || null,
          CategoryID: Number(formData.CategoryID),
          Priority: formData.Priority,
          CreatedBy: createdBy,
          AssignBy: createdBy,
          CreatedDate: formData.CreatedDate || null,
          CompanyName: formData.CompanyName || null,
          ContactPerson: formData.ContactPerson || null,
          ContactNo: formData.ContactNo || null,
          EmailID: formData.EmailID || null,
          StartDate: formData.StartDate || null,
          EndDate: formData.EndDate || null,
          Problem: formData.Problem || null,
          Remarks: formData.Remarks || null,
          OtherRemarks: formData.OtherRemarks || null,
        };

        const response = await fetch(`${API_BASE_URL}/AddTicket`, {
          method: "POST",
          headers: authHeaders,
          body: JSON.stringify(payload),
        });

        const responseText = await response.text();
        if (responseText) {
          try {
            result = JSON.parse(responseText);
          } catch {
            result = {};
          }
        }

        if (!response.ok) {
          throw new Error(
            result?.Message ||
              result?.message ||
              "Unable to create ticket."
          );
        }

        createDoneRef.current = true;

        createdTicketID =
          result?.TicketID ??
          result?.ticketID ??
          result?.Data?.TicketID ??
          result?.Data?.ticketID ??
          result?.data?.TicketID ??
          result?.data?.ticketID;

        if (!createdTicketID) {
          throw new Error(
            "Ticket created, but Ticket ID was not received."
          );
        }
      }

      if (
        formMode === "new" &&
        canAssignTicket &&
        formData.AssignedTo
      ) {
        try {
          const assignResponse = await fetch(
            `${API_BASE_URL}/AssignTicket?TicketID=${encodeURIComponent(
              createdTicketID
            )}&AssignedTo=${encodeURIComponent(
              formData.AssignedTo
            )}&AssignBy=${encodeURIComponent(currentUserId)}`,
            {
              method: "PUT",
              headers: authHeaders,
            }
          );

          const assignResult = await assignResponse.json();

          if (!assignResponse.ok) {
            throw new Error(
              assignResult?.Message ||
                assignResult?.message ||
                "Ticket assignment failed."
            );
          }
        } catch (assignError) {
          await loadTickets();
          await loadTicketById(createdTicketID);

          setError(
            `Ticket created, but assignment failed: ${assignError.message}`
          );
          return;
        }
      } else if (formMode !== "new") {
        isStatusChanged =
          String(formData.Status || "") !==
          String(originalStatusRef.current || "");

        if (isStatusChanged && !canChangeStatus) {
          throw new Error(
            "You do not have permission to change ticket status."
          );
        }

        const isAssignmentChanged =
          String(originalAssignedTo ?? "") !==
          String(formData.AssignedTo ?? "");

        if (
          !canEditTicket &&
          !isStatusChanged &&
          !(hasCommentToSave && canAddComment) &&
          !(isAssignmentChanged && canAssignTicket)
        ) {
          throw new Error(
            "You do not have permission to update this ticket."
          );
        }

        if (canEditTicket) {
          const payload = {
            TicketID: Number(formData.TicketID),
            TicketNo: formData.TicketNo || null,
            Title: formData.Title,
            Description: formData.Description || null,
            CategoryID: Number(formData.CategoryID),
            Priority: formData.Priority,
            ChangedBy: Number(currentUserId),
            CompanyName: formData.CompanyName || null,
            ContactPerson: formData.ContactPerson || null,
            ContactNo: formData.ContactNo || null,
            EmailID: formData.EmailID || null,
            StartDate: formData.StartDate || null,
            EndDate: formData.EndDate || null,
            Problem: formData.Problem || null,
            Remarks: formData.Remarks || null,
            OtherRemarks: formData.OtherRemarks || null,
          };

          const response = await fetch(
            `${API_BASE_URL}/UpdateTicket`,
            {
              method: "PUT",
              headers: authHeaders,
              body: JSON.stringify(payload),
            }
          );

          const responseText = await response.text();
          let updateResult = {};

          if (responseText) {
            try {
              updateResult = JSON.parse(responseText);
            } catch {
              updateResult = {};
            }
          }

          if (!response.ok || updateResult?.Status === 0) {
            throw new Error(
              updateResult?.Message ||
                updateResult?.message ||
                (response.status === 403
                  ? "You don't have permission to edit ticket details."
                  : "Unable to update ticket. Please try again.")
            );
          }
        }

        if (isStatusChanged) {
          const query =
            `TicketID=${encodeURIComponent(formData.TicketID)}` +
            `&Status=${encodeURIComponent(formData.Status)}` +
            `&OldStatus=${encodeURIComponent(originalStatusRef.current || "")}` +
            `&ChangedBy=${encodeURIComponent(currentUserId || "")}`;

          const statusResponse = await fetch(
            `${API_BASE_URL}/ChangeStatus?${query}`,
            {
              method: "PUT",
              headers: authHeaders,
            }
          );

          const statusText = await statusResponse.text();
          let statusResult = {};

          if (statusText) {
            try {
              statusResult = JSON.parse(statusText);
            } catch {
              statusResult = {};
            }
          }

          if (!statusResponse.ok || statusResult?.Status === 0) {
            throw new Error(
              statusResult?.Message ||
                statusResult?.message ||
                (statusResponse.status === 403
                  ? "You do not have permission to change ticket status."
                  : "Unable to change ticket status.")
            );
          }
        }

        if (
          String(originalAssignedTo ?? "") !==
            String(formData.AssignedTo ?? "") &&
          formData.AssignedTo &&
          canAssignTicket
        ) {
          const assignResponse = await fetch(
            `${API_BASE_URL}/AssignTicket?TicketID=${encodeURIComponent(
              formData.TicketID
            )}&AssignedTo=${encodeURIComponent(
              formData.AssignedTo
            )}&AssignBy=${encodeURIComponent(currentUserId)}`,
            {
              method: "PUT",
              headers: authHeaders,
            }
          );

          const assignResult = await assignResponse.json();

          if (!assignResponse.ok || assignResult?.Status === 0) {
            throw new Error(
              assignResult?.Message ||
                assignResult?.message ||
                "Unable to assign ticket."
            );
          }
        }
      }

      await loadTickets();

      const savedTicketID =
        formMode === "new" ? createdTicketID : formData.TicketID;

      if (commentText.trim() && savedTicketID && canAddComment) {
        const commentToSave = commentText.trim();

        const params = new URLSearchParams({
          TicketID: String(savedTicketID),
          Comment: commentToSave,
          CommentedBy: String(currentUserId),
        });

        const commentResponse = await fetch(
          `${API_BASE_URL}/AddTicketComment?${params.toString()}`,
          {
            method: "POST",
            headers: authHeaders,
          }
        );

        const commentResult = await commentResponse.json();

        if (!commentResponse.ok || commentResult?.Status === 0) {
          throw new Error(
            commentResult?.Message ||
              commentResult?.message ||
              "Unable to save comment."
          );
        }

        savedComment =
          getValue(
            commentResult?.Data ?? commentResult?.data,
            "Comment",
            "comment"
          ) || commentToSave;

        localStorage.setItem(
          `ticketLastComment_${currentUserId}_${savedTicketID}`,
          savedComment
        );
      }

      if (formMode === "new") {
        if (savedTicketID) {
          await loadTicketById(savedTicketID);
        } else {
          setPage("list");
        }
      } else {
        await loadTicketById(formData.TicketID);
      }

      if (savedComment) {
        setCommentText(savedComment);
      }

      setMessage(
        formMode === "new"
          ? "Ticket created successfully."
          : !canEditTicket && isStatusChanged
            ? "Ticket status updated successfully."
            : "Ticket updated successfully."
      );
    } catch (err) {
      setError(err.message || "Unable to save ticket.");
    } finally {
      saveLockRef.current = false;
      setSaving(false);
    }
  };

  const handleAssignTicket = () => {
    setError("");
    setMessage("");

    if (!canAssignTicket) {
      setError("You do not have permission to assign or reassign tickets.");
      return;
    }

    if (!formData.TicketID) {
      setError("Please save the ticket first.");
      return;
    }

    if (!formData.AssignedTo) {
      setError("Please select a Support Executive.");
      return;
    }

    if (!currentUserId) {
      setError("Current user information is missing.");
      return;
    }

    setReassignModalOpen(true);
  };

  const confirmAssignTicket = async () => {
    try {
      setAssigning(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_BASE_URL}/AssignTicket?TicketID=${encodeURIComponent(
          formData.TicketID
        )}&AssignedTo=${encodeURIComponent(
          formData.AssignedTo
        )}&AssignBy=${encodeURIComponent(currentUserId)}`,
        {
          method: "PUT",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok || result?.Status === 0) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to assign ticket."
        );
      }

      setReassignModalOpen(false);
      await loadTickets();
      await loadTicketById(formData.TicketID);
      setMessage("Ticket reassigned successfully.");
    } catch (err) {
      console.error("Assign Ticket Error:", err);
      setReassignModalOpen(false);
      setError(err?.message || "Unable to assign ticket.");
    } finally {
      setAssigning(false);
    }
  };

  const handleStatusChange = (newStatus) => {
    if (!newStatus || newStatus === formData.Status) {
      return;
    }
    handleChange("Status", newStatus);
  };

  const filteredTickets = tickets;

  /* =======================================================
     DATE HELPERS
  ======================================================= */

  const formatDate = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const toInputDate = (value) => {
    if (!value) return "";
    const text = String(value);

    if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
      return text.substring(0, 10);
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const getTodayInputDate = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  /* =======================================================
     BACK & DELETE
  ======================================================= */

  const handleCancel = () => {
    setMessage("");
    setError("");
    setHistory([]);
    clearAttachmentPreviewUrls();
    setAttachments([]);
    setAttachmentError("");
    setPage("list");
  };

  const handleDelete = () => {
    setError("");
    setMessage("");

    if (formMode === "new" || !formData.TicketID) {
      setError("Please save the ticket first.");
      return;
    }

    setDeleteModalOpen(true);
  };

  const confirmDeleteTicket = async () => {
    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_BASE_URL}/DeleteTicket?TicketID=${encodeURIComponent(
          formData.TicketID
        )}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result?.Message ||
            result?.message ||
            "Unable to delete ticket."
        );
      }

      setDeleteModalOpen(false);
      setMessage(
        result?.Message ||
          result?.message ||
          "Ticket deleted successfully."
      );

      await loadTickets();

      setFormData(emptyForm);
      setHistory([]);
      clearAttachmentPreviewUrls();
      setAttachments([]);
      setAttachmentError("");

      setTimeout(() => {
        setPage("list");
        setMessage("");
      }, 500);
    } catch (err) {
      setDeleteModalOpen(false);
      setError(err.message || "Unable to delete ticket.");
    } finally {
      setSaving(false);
    }
  };

  /* =======================================================
     ACTIVITY TIMELINE ITEMS
  ======================================================= */

  const activityItems = useMemo(() => {
    const statusItems = (history || []).map((item, index) => {
      const oldStatus = getValue(item, "OldStatus", "oldStatus");
      const newStatus = getValue(item, "NewStatus", "newStatus");
      const changedBy = getValue(
        item,
        "ChangedByName",
        "changedByName"
      );
      const changedDate = getValue(
        item,
        "ChangedDate",
        "changedDate"
      );

      let title = "Status Updated";
      let description = "";

      if (!oldStatus && newStatus === "Open") {
        title = "Ticket Created";
        description = "Open";
      } else if (oldStatus === "Open" && newStatus === "In Progress") {
        title = "Work Started";
        description = "Open → In Progress";
      } else if (
        oldStatus === "In Progress" &&
        newStatus === "Resolved"
      ) {
        title = "Ticket Resolved";
        description = "In Progress → Resolved";
      } else if (oldStatus === "Resolved" && newStatus === "Closed") {
        title = "Ticket Closed";
        description = "Resolved → Closed";
      } else {
        title = "Status Updated";
        description = oldStatus
          ? `${oldStatus} → ${newStatus}`
          : newStatus || "Status updated";
      }

      return {
        id: `status-${
          getValue(
            item,
            "TicketStatusHistoryID",
            "ticketStatusHistoryID"
          ) || index
        }`,
        type: "status",
        title,
        actor: changedBy || "System",
        description,
        date: changedDate,
        sortDate: new Date(changedDate).getTime() || 0,
      };
    });

    const assignmentItems = (assignmentHistory || []).map(
      (item, index) => {
        const assignedToName = getValue(
          item,
          "AssignedToName",
          "assignedToName"
        );
        const assignedByName = getValue(
          item,
          "AssignedByName",
          "assignedByName"
        );
        const assignedDate = getValue(
          item,
          "AssignedDate",
          "assignedDate"
        );

        return {
          id: `assignment-${
            getValue(
              item,
              "TicketAssignmentHistoryID",
              "ticketAssignmentHistoryID"
            ) || index
          }`,
          type: "assignment",
          title: index === 0 ? "Ticket Assigned" : "Ticket Reassigned",
          actor: assignedByName || "Administrator",
          description: `Assigned → ${assignedToName || "Support Executive"}`,
          date: assignedDate,
          sortDate: new Date(assignedDate).getTime() || 0,
        };
      }
    );

    const priorityItems = (priorityHistory || []).map(
      (item, index) => {
        const oldPriority = getValue(
          item,
          "OldPriority",
          "oldPriority"
        );
        const newPriority = getValue(
          item,
          "NewPriority",
          "newPriority"
        );
        const changedByName = getValue(
          item,
          "ChangedByName",
          "changedByName"
        );
        const changedDate = getValue(
          item,
          "ChangedDate",
          "changedDate"
        );

        return {
          id: `priority-${
            getValue(
              item,
              "TicketPriorityHistoryID",
              "ticketPriorityHistoryID"
            ) || index
          }`,
          type: "priority",
          title: "Priority Changed",
          actor: changedByName || "System",
          description: oldPriority
            ? `${oldPriority} → ${newPriority}`
            : newPriority || "Priority changed",
          date: changedDate,
          sortDate: new Date(changedDate).getTime() || 0,
        };
      }
    );

    const commentItems = (commentHistory || []).map((item, index) => {
      const comment = getValue(item, "Comment", "comment");
      const commentedBy = getValue(
        item,
        "CommentedByName",
        "commentedByName"
      );
      const commentedDate = getValue(
        item,
        "CommentedDate",
        "commentedDate"
      );

      return {
        id: `comment-${
          getValue(
            item,
            "TicketCommentHistoryID",
            "ticketCommentHistoryID"
          ) || index
        }`,
        type: "comment",
        title: "Comment Added",
        actor: commentedBy || "User",
        description: comment || "Comment added",
        date: commentedDate,
        sortDate: new Date(commentedDate).getTime() || 0,
      };
    });

    return [
      ...statusItems,
      ...assignmentItems,
      ...priorityItems,
      ...commentItems,
    ].sort((a, b) => a.sortDate - b.sortDate);
  }, [history, assignmentHistory, priorityHistory, commentHistory]);

  return (
    <div className="min-h-screen bg-[#f6f5f8] text-slate-800">
      {emailToast && (
        <div
          role="alert"
          className={`fixed top-5 right-5 z-[9999] flex items-center gap-2 rounded-lg px-4 py-3 text-[13px] font-medium text-white shadow-lg ${
            emailToast.type === "success"
              ? "bg-emerald-700"
              : "bg-rose-700"
          }`}
        >
          {emailToast.type === "success" ? (
            <CheckCircle size={18} />
          ) : (
            <AlertCircle size={18} />
          )}
          <span>{emailToast.text}</span>
        </div>
      )}

      <div className="w-full">
        {/* =================================================
            LIST PAGE
        ================================================== */}
        {page === "list" && (
          <div className="space-y-3">
            {/* HEADER */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#eae5f0] border border-[#d9d2e3] text-[#483f52] flex items-center justify-center shrink-0">
                  <FileText size={18} />
                </div>
                <div>
                  <h1 className="text-[19px] font-bold text-slate-800 leading-tight">
                    Ticket Master
                  </h1>
                  <p className="text-[11.5px] text-slate-500">
                    Manage service tickets and support requests
                  </p>
                </div>
              </div>

              {!permissionLoading && canCreateTicket && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={openNewTicket}
                    className="h-9 px-3.5 rounded-lg bg-[#483f52] text-white text-[12px] font-semibold hover:bg-[#5c5266] inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                  >
                    <Plus size={14} />
                    New Ticket
                  </button>
                </div>
              )}
            </div>

            {/* MESSAGES */}
            {message && (
              <div
                ref={messageRef}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] text-emerald-800"
              >
                {message}
              </div>
            )}

            {error && (
              <div
                ref={errorRef}
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-[12px] text-rose-700 flex items-start gap-2"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* FILTER BAR */}
            <div className="bg-white border border-[#e3dfe8] rounded-xl p-2.5 shadow-2xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2 items-center">
                <div className="relative min-w-0">
                  <Search
                    size={14}
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    value={searchText}
                    onChange={(e) => {
                      setSearchText(e.target.value);
                      setPageNumber(1);
                    }}
                    placeholder="Search ticket, company, contact or title..."
                    className="w-full min-w-0 h-8 rounded-lg border border-slate-200 bg-[#faf9fc] pl-8 pr-2.5 text-[12px] text-slate-800 placeholder:text-slate-400 focus:border-[#9d859c] focus:bg-white focus:outline-none"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPageNumber(1);
                  }}
                  className="w-full min-w-0 h-8 rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 focus:border-[#9d859c] focus:bg-white focus:outline-none"
                >
                  <option value="">All Status</option>
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <select
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setPageNumber(1);
                  }}
                  className="w-full min-w-0 h-8 rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 focus:border-[#9d859c] focus:bg-white focus:outline-none"
                >
                  <option value="">All Priority</option>
                  {priorityOptions.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPageNumber(1);
                  }}
                  className="w-full min-w-0 h-8 rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 focus:border-[#9d859c] focus:bg-white focus:outline-none"
                >
                  <option value="">All Categories</option>
                  {categories.map((category, index) => (
                    <option
                      key={
                        getValue(category, "CategoryID", "categoryID") ??
                        index
                      }
                      value={
                        getValue(category, "CategoryID", "categoryID") ??
                        ""
                      }
                    >
                      {getValue(
                        category,
                        "CategoryName",
                        "categoryName"
                      ) || "Category"}
                    </option>
                  ))}
                </select>

                <select
                  value={assignedFilter}
                  onChange={(e) => {
                    setAssignedFilter(e.target.value);
                    setPageNumber(1);
                  }}
                  className="w-full min-w-0 h-8 rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 focus:border-[#9d859c] focus:bg-white focus:outline-none"
                >
                  <option value="">All Assigned Employees</option>
                  {supportExecutives.map((employee, index) => (
                    <option
                      key={
                        getValue(employee, "UserID", "userID") ?? index
                      }
                      value={
                        getValue(employee, "UserID", "userID") ?? ""
                      }
                    >
                      {getValue(employee, "UserName", "userName") ||
                        getValue(
                          employee,
                          "EmployeeName",
                          "employeeName"
                        ) ||
                        getValue(employee, "FullName", "fullName") ||
                        "Employee"}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  value={fromDateFilter}
                  onChange={(e) => {
                    setFromDateFilter(e.target.value);
                    setPageNumber(1);
                  }}
                  className="w-full min-w-0 h-8 rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 focus:border-[#9d859c] focus:bg-white focus:outline-none"
                />

                <input
                  type="date"
                  value={toDateFilter}
                  min={fromDateFilter || undefined}
                  onChange={(e) => {
                    setToDateFilter(e.target.value);
                    setPageNumber(1);
                  }}
                  className="w-full min-w-0 h-8 rounded-lg border border-slate-200 bg-[#faf9fc] px-2.5 text-[12px] text-slate-800 focus:border-[#9d859c] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* TICKET CARDS */}
            {loading && tickets.length === 0 ? (
              <div className="bg-white border border-[#e3dfe8] rounded-xl py-12 text-center text-[13px] text-slate-500">
                Loading tickets...
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="bg-white border border-[#e3dfe8] rounded-xl py-12 text-center">
                <div className="mx-auto mb-2.5 w-11 h-11 rounded-xl bg-[#f3eff7] text-[#483f52] flex items-center justify-center">
                  <FileText size={20} />
                </div>
                <div className="text-[14px] font-semibold text-slate-800">
                  No tickets found
                </div>
                <p className="text-[12px] text-slate-500 mt-1">
                  Create a new ticket or change your filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 w-full">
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
                  const company = getValue(
                    ticket,
                    "CompanyName",
                    "companyName"
                  );
                  const contact = getValue(
                    ticket,
                    "ContactPerson",
                    "contactPerson"
                  );
                  const problem = getValue(
                    ticket,
                    "Problem",
                    "problem"
                  );
                  const priority = getValue(
                    ticket,
                    "Priority",
                    "priority"
                  );
                  const status = getValue(ticket, "Status", "status");
                  const assignedTo = getValue(
                    ticket,
                    "AssignedToName",
                    "assignedToName"
                  );
                  const createdBy = getValue(
                    ticket,
                    "CreatedByName",
                    "createdByName"
                  );
                  const createdDate = getValue(
                    ticket,
                    "CreatedDate",
                    "createdDate"
                  );
                  const slaDueDate =
                    ticket.SLADueDate || ticket.slaDueDate || "";
                  const slaStatus = getSLAStatus(slaDueDate, now);

                  return (
                    <button
                      key={ticketID || `${ticketNo}-${index}`}
                      type="button"
                      onClick={() => loadTicketById(ticketID)}
                      className="w-full text-left bg-white border border-[#e3dfe8] hover:border-[#9d859c] hover:shadow-md rounded-xl px-4 py-3 transition cursor-pointer shadow-2xs"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                        <div className="min-w-0 lg:max-w-[44%] flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[13px] font-bold text-slate-900">
                              {ticketNo || "Ticket"}
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <StatusBadge status={status} />
                              <PriorityBadge priority={priority} />
                              <SLABadge status={slaStatus} />
                            </div>
                          </div>

                          <div className="text-[13.5px] font-semibold text-slate-800 mt-1 truncate">
                            {title || problem || "Ticket Issue"}
                          </div>

                          <div className="text-[12px] text-slate-500 mt-0.5 truncate">
                            {problem || "No problem description"}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-7 text-[12px] text-slate-700 lg:mr-auto lg:pl-2">
                          <span
                            className="inline-flex items-center gap-2 font-medium text-slate-800"
                            title={company || "-"}
                          >
                            <Building2
                              size={13}
                              className="text-slate-400 shrink-0"
                            />
                            <span>{company || "-"}</span>
                          </span>

                          <span
                            className="inline-flex items-center gap-1.5 text-slate-600"
                            title={contact || "-"}
                          >
                            <UserRound
                              size={13}
                              className="text-slate-400 shrink-0"
                            />
                            <span>{contact || "-"}</span>
                          </span>
                        </div>

                        <div className="flex flex-col items-start lg:items-end justify-between gap-1 text-[11.5px] text-slate-500 lg:mr-12 shrink-0">
                          <div className="flex items-center gap-3 flex-wrap">
                            <span>
                              Entry By:{" "}
                              <span className="text-slate-700 font-medium">
                                {createdBy || "-"}
                              </span>
                            </span>
                            <span>
                              SLA Due:{" "}
                              <span className="text-slate-700 font-medium">
                                {formatDate(slaDueDate)}
                              </span>
                            </span>
                          </div>

                          <div className="flex items-center gap-10 flex-wrap">
                            <span>
                              Assigned To:{" "}
                              <span className="text-slate-800 font-semibold">
                                {assignedTo || "-"}
                              </span>
                            </span>
                            <span className="text-slate-600">
                              {formatDate(createdDate)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* PAGINATION */}
            {totalPages > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-3.5 py-2.5 bg-white border border-[#e3dfe8] rounded-xl">
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-slate-600">
                  <span>
                    Showing{" "}
                    <span className="font-semibold text-slate-800">
                      {(pageNumber - 1) * pageSize + 1}
                    </span>{" "}
                    –{" "}
                    <span className="font-semibold text-slate-800">
                      {Math.min(pageNumber * pageSize, totalRecords)}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-slate-800">
                      {totalRecords}
                    </span>{" "}
                    tickets
                  </span>

                  <div className="flex items-center gap-1.5">
                    <span>Rows:</span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        setPageSize(Number(e.target.value));
                        setPageNumber(1);
                      }}
                      className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[12px] text-slate-800 focus:outline-none"
                    >
                      <option value={12}>12</option>
                      <option value={24}>24</option>
                      <option value={48}>48</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPageNumber((prev) => Math.max(1, prev - 1))
                    }
                    disabled={pageNumber <= 1}
                    className="h-7 min-w-7 px-2 rounded-md border border-slate-200 bg-white text-[12px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Previous page"
                  >
                    ‹
                  </button>

                  {Array.from(
                    { length: Math.min(5, totalPages) },
                    (_, index) =>
                      Math.max(
                        1,
                        Math.min(pageNumber - 2, totalPages - 4)
                      ) + index
                  ).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPageNumber(p)}
                      className={`h-7 min-w-7 px-2 rounded-md border text-[12px] font-medium cursor-pointer ${
                        pageNumber === p
                          ? "bg-[#483f52] border-[#483f52] text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {p}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setPageNumber((prev) =>
                        Math.min(totalPages, prev + 1)
                      )
                    }
                    disabled={pageNumber >= totalPages}
                    className="h-7 min-w-7 px-2 rounded-md border border-slate-200 bg-white text-[12px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    aria-label="Next page"
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =================================================
            FORM PAGE
        ================================================== */}
        {page === "form" && (
          <div className="space-y-3">
            {/* FORM HEADER */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="w-9 h-9 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft size={16} />
                </button>

                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-[19px] font-bold text-slate-800">
                      {formMode === "new" ? "New Ticket" : "Edit Ticket"}
                    </h1>

                    {formMode === "edit" && formData.TicketNo && (
                      <span className="px-2 py-0.5 rounded-md bg-[#efeaf4] text-[#483f52] text-[11px] font-bold">
                        {formData.TicketNo}
                      </span>
                    )}
                  </div>

                  <p className="text-[11.5px] text-slate-500">
                    {formMode === "new"
                      ? "Create a new service ticket"
                      : "Edit existing ticket details"}
                  </p>
                </div>
              </div>

              {formMode === "edit" && (
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={formData.Status} />
                  <PriorityBadge priority={formData.Priority} />
                </div>
              )}
            </div>

            {/* MESSAGES */}
            {message && (
              <div
                ref={messageRef}
                className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] text-emerald-800"
              >
                {message}
              </div>
            )}

            {error && (
              <div
                ref={errorRef}
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-[12px] text-rose-700 flex items-start gap-2"
              >
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* 01 BASIC */}
            <Section
              number="01"
              title="What do you need help with?"
              subtitle="Ticket identification and issue information"
              icon={<FileText size={17} />}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                <Field label="Ticket No">
                  <input
                    value={formData.TicketNo}
                    readOnly
                    placeholder="Auto generated"
                    className={`${inputClass} bg-slate-50 cursor-not-allowed`}
                  />
                </Field>

                <Field label="Title" required>
                  <input
                    value={formData.Title}
                    onChange={(e) => handleChange("Title", e.target.value)}
                    placeholder="Enter ticket title"
                    className={inputClass}
                  />
                </Field>

                <Field label="Category" required>
                  <SelectBox
                    value={formData.CategoryID}
                    onChange={(e) =>
                      handleChange("CategoryID", e.target.value)
                    }
                  >
                    <option value="">Select Category</option>
                    {categories.map((category) => (
                      <option
                        key={getValue(
                          category,
                          "CategoryID",
                          "categoryID"
                        )}
                        value={getValue(
                          category,
                          "CategoryID",
                          "categoryID"
                        )}
                      >
                        {getValue(
                          category,
                          "CategoryName",
                          "categoryName"
                        )}
                      </option>
                    ))}
                  </SelectBox>
                </Field>

                <Field label="Ticket Date">
                  <input
                    type="date"
                    value={toInputDate(formData.CreatedDate)}
                    onChange={(e) =>
                      handleChange("CreatedDate", e.target.value)
                    }
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="mt-3">
                <Field label="Description">
                  <textarea
                    value={formData.Description}
                    onChange={(e) =>
                      handleChange("Description", e.target.value)
                    }
                    placeholder="Enter ticket description"
                    rows={3}
                    className={textareaClass}
                  />
                </Field>
              </div>
            </Section>

            {/* 02 CUSTOMER */}
            <Section
              number="02"
              title="Customer"
              subtitle="Customer and contact information"
              icon={<Building2 size={17} />}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Field label="Company Name">
                  <input
                    value={formData.CompanyName}
                    onChange={(e) =>
                      handleChange("CompanyName", e.target.value)
                    }
                    placeholder="Enter company name"
                    className={inputClass}
                  />
                </Field>

                <Field label="Contact Person">
                  <input
                    value={formData.ContactPerson}
                    onChange={(e) =>
                      handleChange("ContactPerson", e.target.value)
                    }
                    placeholder="Enter contact person"
                    className={inputClass}
                  />
                </Field>

                <Field label="Contact No">
                  <div className="relative">
                    <Phone
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={formData.ContactNo}
                      onChange={(e) =>
                        handleChange("ContactNo", e.target.value)
                      }
                      placeholder="Enter contact number"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </Field>

                <Field label="Email ID">
                  <div className="relative">
                    <input
                      type="email"
                      value={formData.EmailID}
                      onChange={(e) =>
                        handleChange("EmailID", e.target.value)
                      }
                      placeholder="Enter email ID"
                      className={`${inputClass} pr-10`}
                    />

                    <button
                      type="button"
                      onClick={handleSendMail}
                      disabled={!formData.EmailID || mailSending}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed"
                      title={mailSending ? "Sending Mail..." : "Send Mail"}
                    >
                      {mailSending ? (
                        <Loader2 size={15} className="animate-spin" />
                      ) : (
                        <Mail size={15} />
                      )}
                    </button>
                  </div>
                </Field>
              </div>
            </Section>

            {/* 03 SERVICE CONTEXT */}
            <Section
              number="03"
              title="Service Context"
              subtitle="Dates and ticket priority"
              icon={<CalendarDays size={17} />}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3 items-center">
                <Field label="Start Date">
                  <input
                    type="date"
                    value={toInputDate(formData.StartDate)}
                    onChange={(e) =>
                      handleChange("StartDate", e.target.value)
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="End Date">
                  <input
                    type="date"
                    value={toInputDate(formData.EndDate)}
                    onChange={(e) =>
                      handleChange("EndDate", e.target.value)
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Priority" required>
                  <SelectBox
                    value={formData.Priority}
                    onChange={(e) =>
                      handleChange("Priority", e.target.value)
                    }
                  >
                    <option value="">Select Priority</option>
                    {priorityOptions.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </SelectBox>
                </Field>

                <Field label="SLA Due Date">
                  <input
                    value={
                      formData.SLADueDate
                        ? formatDateTime(formData.SLADueDate)
                        : "—"
                    }
                    readOnly
                    className={`${inputClass} bg-slate-50 cursor-not-allowed`}
                  />
                </Field>

                <Field label="SLA Status">
                  <div className="pt-1">
                    <SLABadge
                      status={getSLAStatus(formData.SLADueDate, now)}
                    />
                  </div>
                </Field>
              </div>
            </Section>

            {/* 04 ASSIGNMENT */}
            <Section
              number="04"
              title="Assignment"
              subtitle="Ticket assignment information"
              icon={<Users size={17} />}
            >
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                <Field label="Assign By">
                  <input
                    type="text"
                    value={
                      formMode === "new"
                        ? currentUsername
                        : formData.AssignByName || "-"
                    }
                    readOnly
                    className={`${inputClass} bg-slate-50 cursor-not-allowed`}
                  />
                </Field>

                <Field label="Assign To">
                  <div className="flex items-center gap-2">
                    <select
                      value={formData.AssignedTo || ""}
                      onChange={(e) => {
                        const selectedID = e.target.value;
                        const selectedUser = supportExecutives.find(
                          (user) =>
                            String(user.UserID ?? user.userID) ===
                            String(selectedID)
                        );

                        handleChange("AssignedTo", selectedID);
                        handleChange(
                          "AssignedToName",
                          selectedUser?.UserName ??
                            selectedUser?.userName ??
                            selectedUser?.Name ??
                            selectedUser?.name ??
                            selectedUser?.EmployeeName ??
                            selectedUser?.employeeName ??
                            selectedUser?.FullName ??
                            selectedUser?.fullName ??
                            ""
                        );
                      }}
                      disabled={!canAssignTicket || assigning}
                      className={`${inputClass} ${
                        !canAssignTicket
                          ? "bg-slate-50 cursor-not-allowed"
                          : ""
                      }`}
                    >
                      <option value="">Select</option>

                      {formData.AssignedTo &&
                        !supportExecutives.some(
                          (user) =>
                            String(user.UserID ?? user.userID) ===
                            String(formData.AssignedTo)
                        ) && (
                          <option value={formData.AssignedTo}>
                            {formData.AssignedToName || "Assigned User"}
                          </option>
                        )}

                      {supportExecutives.map((user) => (
                        <option
                          key={user.UserID ?? user.userID}
                          value={user.UserID ?? user.userID}
                        >
                          {user.UserName ??
                            user.userName ??
                            user.Name ??
                            user.name}
                        </option>
                      ))}
                    </select>

                    {canAssignTicket &&
                      formMode === "edit" &&
                      formData.TicketID > 0 && (
                        <button
                          type="button"
                          onClick={handleAssignTicket}
                          disabled={assigning || !formData.AssignedTo}
                          className="h-9 px-3 rounded-lg bg-[#483f52] text-white text-[12px] font-semibold hover:bg-[#5c5266] disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                        >
                          {assigning ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Users size={14} />
                          )}
                          {assigning
                            ? "Saving..."
                            : formData.AssignedTo
                              ? "Reassign"
                              : "Assign"}
                        </button>
                      )}
                  </div>
                </Field>

                <Field label="Status">
                  <SelectBox
                    value={formData.Status || "Open"}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    disabled={
                      permissionLoading ||
                      !canChangeStatus ||
                      formMode === "new" ||
                      saving
                    }
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </SelectBox>
                </Field>

                <Field label="Entry By">
                  <input
                    value={formData.CreatedByName || currentUsername}
                    readOnly
                    className={`${inputClass} bg-slate-50 cursor-not-allowed`}
                  />
                </Field>
              </div>
            </Section>

            {/* 05 ADDITIONAL INFORMATION */}
            <Section
              number="05"
              title="Additional Information"
              subtitle="Problem and other ticket information"
              icon={<FileText size={17} />}
            >
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <Field label="Problem">
                  <textarea
                    value={formData.Problem}
                    onChange={(e) =>
                      handleChange("Problem", e.target.value)
                    }
                    placeholder="Enter problem"
                    rows={3}
                    className={textareaClass}
                  />
                </Field>

                <Field label="Remarks">
                  <textarea
                    value={formData.Remarks}
                    onChange={(e) =>
                      handleChange("Remarks", e.target.value)
                    }
                    placeholder="Enter remarks"
                    rows={3}
                    className={textareaClass}
                  />
                </Field>

                <Field label="Other Remarks">
                  <textarea
                    value={formData.OtherRemarks}
                    onChange={(e) =>
                      handleChange("OtherRemarks", e.target.value)
                    }
                    placeholder="Enter other remarks"
                    rows={3}
                    className={textareaClass}
                  />
                </Field>

                <Field label="Comment">
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Enter comment"
                    rows={3}
                    className={textareaClass}
                  />
                </Field>
              </div>
            </Section>

            {/* 06 ATTACHMENTS */}
            <Section
              number="06"
              title="Attachments"
              subtitle="Upload photos and supporting documents for this ticket"
              icon={<FileText size={17} />}
            >
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#efeaf4] text-[#483f52] flex items-center justify-center">
                      <Upload size={18} />
                    </div>
                    <div>
                      <div className="text-[13px] font-semibold text-slate-800">
                        Upload Attachment
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Images, PDF, Word, Excel or text files · Maximum 10 MB
                      </div>
                    </div>
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      className="hidden"
                      accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                      onChange={handleAttachmentUpload}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (formMode === "new" || !formData.TicketID) {
                          setAttachmentError(
                            "Please save the ticket first, then upload files."
                          );
                          return;
                        }
                        fileInputRef.current?.click();
                      }}
                      disabled={uploadingFile}
                      className="h-8 px-3.5 rounded-lg bg-[#483f52] text-white text-[12px] font-semibold hover:bg-[#5c5266] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {uploadingFile ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Upload size={14} />
                      )}
                      {uploadingFile ? "Uploading..." : "Choose File"}
                    </button>
                  </div>
                </div>

                {attachmentError && (
                  <div
                    ref={attachmentErrorRef}
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-[12px] text-rose-700"
                  >
                    {attachmentError}
                  </div>
                )}

                {formMode === "new" && (
                  <div className="text-[11px] text-slate-400">
                    Save the ticket first to enable attachments.
                  </div>
                )}

                {attachmentLoading ? (
                  <div className="py-6 text-center text-[12px] text-slate-400">
                    Loading attachments...
                  </div>
                ) : attachments.length === 0 ? (
                  <div className="py-6 text-center border border-slate-100 rounded-xl bg-white text-[12px] text-slate-400">
                    No attachments uploaded for this ticket.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {attachments.map((file, index) => {
                      const fileName =
                        file.FileName ?? file.fileName ?? "Attachment";
                      const storedFileName =
                        file.StoredFileName ?? file.storedFileName ?? "";
                      const isImage =
                        file.IsImage ?? file.isImage ?? false;
                      const previewUrl =
                        file.previewUrl ?? file.PreviewUrl;
                      const size = Number(file.Size ?? file.size ?? 0);
                      const sizeText =
                        size > 1024 * 1024
                          ? `${(size / (1024 * 1024)).toFixed(1)} MB`
                          : `${Math.max(1, Math.round(size / 1024))} KB`;

                      return (
                        <div
                          key={`${storedFileName}-${index}`}
                          className="border border-slate-200 rounded-xl overflow-hidden bg-white"
                        >
                          {isImage && previewUrl ? (
                            <button
                              type="button"
                              onClick={() => handleAttachmentPreview(file)}
                              className="w-full h-32 bg-slate-50 flex items-center justify-center overflow-hidden"
                            >
                              <img
                                src={previewUrl}
                                alt={fileName}
                                className="max-w-full max-h-full object-contain"
                              />
                            </button>
                          ) : (
                            <div className="h-32 bg-slate-50 flex items-center justify-center text-slate-400">
                              {isImage ? (
                                <ImageIcon size={32} />
                              ) : (
                                <FileText size={32} />
                              )}
                            </div>
                          )}

                          <div className="p-3">
                            <div
                              className="text-[12px] font-semibold text-slate-800 truncate"
                              title={fileName}
                            >
                              {fileName}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {sizeText}
                            </div>

                            <div className="mt-2.5 flex items-center gap-2">
                              {isImage && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAttachmentPreview(file)
                                  }
                                  className="h-7 px-2.5 rounded-md border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye size={12} />
                                  Preview
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  handleAttachmentDownload(file)
                                }
                                className="h-7 px-2.5 rounded-md border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download size={12} />
                                Download
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleAttachmentDelete(file)
                                }
                                className="ml-auto h-7 w-7 rounded-md border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                                title="Delete attachment"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </Section>

            {/* 07 ACTIVITY / HISTORY */}
            {formMode === "edit" &&
              !permissionLoading &&
              canViewHistory && (
                <Section
                  number="07"
                  title="Activity"
                  subtitle="Ticket history"
                  icon={<History size={17} />}
                >
                  {historyLoading ? (
                    <div className="py-6 text-center text-[12px] text-slate-400">
                      Loading activity...
                    </div>
                  ) : activityItems.length === 0 ? (
                    <div className="py-6 text-center text-[12px] text-slate-400">
                      No activity available for this ticket.
                    </div>
                  ) : (
                    <div className="relative ml-2 space-y-3">
                      {activityItems.map((item) => (
                        <div
                          key={item.id}
                          className="relative pl-6 border-l border-slate-200"
                        >
                          <div className="text-[12.5px] font-semibold text-slate-800">
                            {item.actor}
                          </div>
                          <div className="text-[12px] font-medium text-slate-600">
                            {item.title}
                          </div>
                          <div className="text-[11.5px] text-slate-500">
                            {item.description}
                          </div>
                          <div className="text-[10.5px] text-slate-400 mt-0.5">
                            {formatDateTime(item.date)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>
              )}

            {/* IMAGE PREVIEW MODAL */}
            {previewImage && (
              <div
                className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-5"
                onClick={() => setPreviewImage(null)}
              >
                <div
                  className="relative max-w-5xl max-h-[90vh] bg-white rounded-xl p-3 shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewImage(null)}
                    className="absolute -right-3 -top-3 w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-700 flex items-center justify-center shadow cursor-pointer"
                  >
                    <X size={15} />
                  </button>

                  <div className="w-[75vw] max-w-5xl h-[70vh] flex items-center justify-center overflow-hidden">
                    <img
                      src={previewImage.url}
                      alt={previewImage.name}
                      className="max-w-full max-h-full object-contain rounded-lg"
                    />
                  </div>

                  <div className="px-1 pt-2 text-[11px] text-slate-500 truncate">
                    {previewImage.name}
                  </div>
                </div>
              </div>
            )}

            {/* STICKY ACTION BAR */}
            <div className="sticky bottom-2 z-20 bg-white/95 backdrop-blur border border-[#e3dfe8] rounded-xl px-3.5 py-2 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <div className="text-[11px] text-slate-400">
                {formMode === "new"
                  ? "New ticket"
                  : `Editing ${formData.TicketNo || "ticket"}`}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-[12px] font-semibold hover:bg-rose-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={14} />
                  Delete
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-[12px] font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <X size={14} />
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="h-8 px-3.5 rounded-lg bg-[#483f52] text-white text-[12px] font-semibold hover:bg-[#5c5266] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* =================================================
          CUSTOM REASSIGN POPUP MODAL
      ================================================== */}
      {reassignModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#162a45]/45 backdrop-blur-[2px] p-4"
          onClick={() => !assigning && setReassignModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reassign-modal-title"
            className="w-full max-w-[400px] overflow-hidden rounded-2xl border border-[#e3dfe8] bg-white shadow-[0_24px_60px_-15px_rgba(22,42,69,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#483f52] via-[#9d859c] to-[#483f52]" />

            <div className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ded8e6] bg-[#f4f1f7] text-[#483f52]">
                  <Users size={20} strokeWidth={2.2} />
                </div>

                <button
                  type="button"
                  disabled={assigning}
                  onClick={() => setReassignModalOpen(false)}
                  aria-label="Close reassign modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#f6f5f8] hover:text-slate-700 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <h3
                id="reassign-modal-title"
                className="mt-4 text-[18px] font-bold tracking-tight text-slate-800"
              >
                Confirm Ticket Assignment
              </h3>

              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500">
                Assign ticket{" "}
                <span className="font-semibold text-[#483f52]">
                  {formData.TicketNo || `#${formData.TicketID}`}
                </span>{" "}
                to{" "}
                <span className="font-semibold text-slate-800">
                  {formData.AssignedToName || "selected executive"}
                </span>
                ?
              </p>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={assigning}
                  onClick={() => setReassignModalOpen(false)}
                  className="h-9 rounded-xl border border-[#e3dfe8] bg-white px-4 text-[12px] font-semibold text-slate-700 transition hover:bg-[#faf9fc] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={assigning}
                  onClick={confirmAssignTicket}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#483f52] px-4 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#5c5266] disabled:opacity-60 cursor-pointer"
                >
                  {assigning && <Loader2 size={14} className="animate-spin" />}
                  <span>{assigning ? "Assigning..." : "Confirm"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================
          CUSTOM DELETE POPUP MODAL
      ================================================== */}
      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#162a45]/45 backdrop-blur-[2px] p-4"
          onClick={() => !saving && setDeleteModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            className="w-full max-w-[400px] overflow-hidden rounded-2xl border border-[#e3dfe8] bg-white shadow-[0_24px_60px_-15px_rgba(22,42,69,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-[#b91c1c] via-[#dc2626] to-[#483f52]" />

            <div className="p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-[#b91c1c]">
                  <Trash2 size={20} strokeWidth={2.2} />
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDeleteModalOpen(false)}
                  aria-label="Close delete modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-[#f6f5f8] hover:text-slate-700 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <h3
                id="delete-modal-title"
                className="mt-4 text-[18px] font-bold tracking-tight text-slate-800"
              >
                Delete Ticket
              </h3>

              <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-500">
                Are you sure you want to delete ticket{" "}
                <span className="font-semibold text-[#b91c1c]">
                  {formData.TicketNo || `#${formData.TicketID}`}
                </span>
                ? This action cannot be undone.
              </p>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDeleteModalOpen(false)}
                  className="h-9 rounded-xl border border-[#e3dfe8] bg-white px-4 text-[12px] font-semibold text-slate-700 transition hover:bg-[#faf9fc] cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={confirmDeleteTicket}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#b91c1c] px-4 text-[12px] font-semibold text-white shadow-sm transition hover:bg-[#991b1b] disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  <span>{saving ? "Deleting..." : "Delete"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================
   SUB-COMPONENTS
========================================================= */

function Section({ number, title, subtitle, icon, children }) {
  return (
    <section className="bg-white border border-[#e3dfe8] rounded-2xl shadow-2xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#f4f1f7] text-[#483f52] flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[#9d859c]">
              {number}
            </span>
            <h2 className="text-[15px] font-semibold text-slate-800">
              {title}
            </h2>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
        </div>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block mb-1 text-[12px] font-semibold text-slate-700">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

function SelectBox({ value, onChange, children, disabled = false }) {
  return (
    <div className="relative">
      <select
        value={value ?? ""}
        onChange={onChange}
        disabled={disabled}
        className={`${inputClass} appearance-none pr-8 ${
          disabled ? "bg-slate-50 cursor-not-allowed" : "cursor-pointer"
        }`}
      >
        {children}
      </select>
      <ChevronDown
        size={15}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
      />
    </div>
  );
}

function StatusBadge({ status }) {
  const value = status || "Open";

  const colorClass =
    value === "Closed"
      ? "bg-slate-100 text-slate-700 border-slate-200"
      : value === "Resolved"
        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
        : value === "In Progress"
          ? "bg-sky-50 text-sky-700 border-sky-200"
          : "bg-amber-50 text-amber-700 border-amber-200";

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${colorClass}`}
    >
      {value}
    </span>
  );
}

function PriorityBadge({ priority }) {
  const value = priority || "—";

  const colorClass =
    value === "Critical"
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : value === "High"
        ? "bg-orange-50 text-orange-700 border-orange-200"
        : value === "Medium"
          ? "bg-amber-50 text-amber-700 border-amber-200"
          : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${colorClass}`}
    >
      {value}
    </span>
  );
}

function SLABadge({ status }) {
  const value = status || "—";

  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full border border-[#ded8e6] bg-[#f4f1f7] text-[#5c5266] text-[10px] font-semibold whitespace-nowrap">
      {value}
    </span>
  );
}

function getSLAStatus(dueDate, currentTime = Date.now()) {
  if (!dueDate) return "—";

  const due = new Date(dueDate).getTime();
  if (Number.isNaN(due)) return "—";

  if (due <= currentTime) return "SLA Breached";

  const remainingHours = (due - currentTime) / (1000 * 60 * 60);
  if (remainingHours <= 2) return "At Risk";

  return "Within SLA";
}