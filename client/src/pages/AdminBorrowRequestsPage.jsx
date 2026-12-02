import { useState, useEffect } from "react";
import { getJson, patchJson } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

// the buttons shown for each status (these match the rules on the server)
const ACTIONS = {
  REQUESTED: [["APPROVED", "Approve"], ["CANCELLED", "Reject"]],
  APPROVED: [["BORROWED", "Mark borrowed"], ["CANCELLED", "Cancel"]],
  BORROWED: [["RETURNED", "Mark returned"], ["OVERDUE", "Mark overdue"]],
  OVERDUE: [["RETURNED", "Mark returned"]],
  RETURNED: [],
  CANCELLED: [],
};

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "-";
}

function AdminBorrowRequestsPage() {
  const { token } = useAuth();
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("");
  const [status, setStatus] = useState("loading"); // loading, error or success
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    const query = filter ? `?status=${filter}` : "";

    getJson(`/admin/borrow-requests${query}`, token)
      .then((data) => {
        if (ignore) return;
        setRequests(data);
        setStatus("success");
      })
      .catch((err) => {
        if (ignore) return;
        setNotice({ type: "error", text: err.message });
        setStatus("error");
      });

    return () => {
      ignore = true;
    };
  }, [token, filter, attempt]);

  async function changeStatus(request, newStatus) {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await patchJson(`/admin/borrow-requests/${request.id}`, { status: newStatus }, token);

      let text = `Request ${request.id} is now ${updated.status}.`;
      if (newStatus === "RETURNED") {
        text = updated.fineAmount > 0
          ? `Returned. Late fine: ${updated.fineAmount}`
          : "Returned on time. No fine.";
      }
      setNotice({ type: "success", text });
      setAttempt(attempt + 1);
    } catch (err) {
      // for example: "No copies of this book are available right now"
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="list-header">
        <h1>Borrow requests</h1>
        <label className="field">
          <span>Show</span>
          <select value={filter} onChange={(e) => { setStatus("loading"); setFilter(e.target.value); }}>
            <option value="">All requests</option>
            {Object.keys(ACTIONS).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      {notice && (
        <p className={notice.type === "success" ? "form-success" : "form-error"} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}

      {status === "loading" && <p role="status">Loading requests...</p>}

      {status === "error" && (
        <div className="state-box">
          <button onClick={() => { setStatus("loading"); setNotice(null); setAttempt(attempt + 1); }}>Try again</button>
        </div>
      )}

      {status === "success" && requests.length === 0 && (
        <div className="state-box">
          <h2>No requests found</h2>
        </div>
      )}

      {status === "success" && requests.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Patron</th>
                <th>Book</th>
                <th>Status</th>
                <th>Requested</th>
                <th>Due</th>
                <th>Fine</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>
                    {request.user?.name}
                    <div className="author">{request.user?.email}</div>
                  </td>
                  <td>
                    <strong>{request.bookTitle}</strong>
                    <div className="author">{request.bookAuthor}</div>
                  </td>
                  <td>
                    <span className={`status status-${request.status.toLowerCase()}`}>{request.status}</span>
                  </td>
                  <td>{formatDate(request.requestDate)}</td>
                  <td>{formatDate(request.dueDate)}</td>
                  <td>{request.fineAmount > 0 ? request.fineAmount : "-"}</td>
                  <td className="actions">
                    {ACTIONS[request.status].map(([newStatus, label]) => (
                      <button
                        key={newStatus}
                        className={newStatus === "CANCELLED" ? "small danger" : "small"}
                        disabled={busy}
                        onClick={() => changeStatus(request, newStatus)}
                      >
                        {label}
                      </button>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default AdminBorrowRequestsPage;