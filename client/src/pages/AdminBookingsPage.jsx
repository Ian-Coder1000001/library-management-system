



import { useState, useEffect } from "react";
import { getJson, patchJson } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

function AdminBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, error or success
  const [notice, setNotice] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;

    getJson("/admin/bookings", token)
      .then((data) => {
        if (ignore) return;
        setBookings(data);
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
  }, [token, attempt]);

  async function cancelBooking(booking) {
    setNotice(null);
    try {
      await patchJson(`/admin/bookings/${booking.id}/cancel`, undefined, token);
      setNotice({ type: "success", text: `Booking ${booking.id} was cancelled.` });
      setAttempt(attempt + 1);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  }

  return (
    <>
      <h1>Space bookings</h1>

      {notice && (
        <p className={notice.type === "success" ? "form-success" : "form-error"} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}

      {status === "loading" && <p role="status">Loading bookings...</p>}

      {status === "error" && (
        <div className="state-box">
          <button onClick={() => { setStatus("loading"); setNotice(null); setAttempt(attempt + 1); }}>Try again</button>
        </div>
      )}

      {status === "success" && bookings.length === 0 && (
        <div className="state-box">
          <h2>No bookings yet</h2>
        </div>
      )}

      {status === "success" && bookings.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Space</th>
                <th>Date</th>
                <th>Time</th>
                <th>Patron</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.space?.name}</td>
                  <td>{booking.date}</td>
                  <td>
                    {booking.startTime} - {booking.endTime}
                  </td>
                  <td>
                    {booking.user?.name}
                    <div className="author">{booking.user?.email}</div>
                  </td>
                  <td>
                    <span className={`status status-${booking.status.toLowerCase()}`}>{booking.status}</span>
                  </td>
                  <td>
                    {booking.status === "CONFIRMED" && (
                      <button className="small danger" onClick={() => cancelBooking(booking)}>
                        Cancel booking
                      </button>
                    )}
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

export default AdminBookingsPage;