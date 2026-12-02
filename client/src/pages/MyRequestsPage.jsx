import { useState, useEffect } from "react";
import { getJson, patchJson } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "-";
}

function MyRequestsPage() {
  const { token } = useAuth();
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState("loading"); // loading, error or success
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0); // bump to load the lists again

  useEffect(() => {
    let ignore = false;

    Promise.all([getJson("/borrow-requests/mine", token), getJson("/bookings/mine", token)])
      .then(([requestList, bookingList]) => {
        if (ignore) return;
        setRequests(requestList);
        setBookings(bookingList);
        setStatus("success");
      })
      .catch((err) => {
        if (ignore) return;
        setMessage(err.message);
        setStatus("error");
      });

    return () => {
      ignore = true;
    };
  }, [token, attempt]);

  async function cancel(path) {
    setMessage("");
    try {
      await patchJson(path, undefined, token);
      setAttempt(attempt + 1);
    } catch (err) {
      setMessage(err.message);
    }
  }

  if (status === "loading") {
    return <p role="status">Loading your requests...</p>;
  }

  if (status === "error") {
    return (
      <div className="state-box" role="alert">
        <h2>Could not load your requests</h2>
        <p>{message}</p>
        <button onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>Try again</button>
      </div>
    );
  }

  return (
    <>
      <h1>My borrow requests</h1>
      {message && <p className="form-error" role="alert">{message}</p>}

      {requests.length === 0 ? (
        <p>You have no borrow requests yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Book</th>
                <th>Status</th>
                <th>Requested</th>
                <th>Due</th>
                <th>Fine</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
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
                  <td>
                    {request.status === "REQUESTED" && (
                      <button className="small secondary" onClick={() => cancel(`/borrow-requests/${request.id}/cancel`)}>
                        Cancel request
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2>My space bookings</h2>
      {bookings.length === 0 ? (
        <p>You have no space bookings yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Space</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.space.name}</td>
                  <td>{booking.date}</td>
                  <td>
                    {booking.startTime} - {booking.endTime}
                  </td>
                  <td>
                    <span className={`status status-${booking.status.toLowerCase()}`}>{booking.status}</span>
                  </td>
                  <td>
                    {booking.status === "CONFIRMED" && (
                      <button className="small secondary" onClick={() => cancel(`/bookings/${booking.id}/cancel`)}>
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

export default MyRequestsPage;