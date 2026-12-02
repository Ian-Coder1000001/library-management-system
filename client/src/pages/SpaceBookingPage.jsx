import { useState, useEffect } from "react";
import { getJson, postJson } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

function SpaceBookingPage() {
  const { token } = useAuth();
  const [spaces, setSpaces] = useState([]);
  const [form, setForm] = useState({ spaceId: "", date: "", startTime: "", endTime: "" });
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [sending, setSending] = useState(false);

  // today as YYYY-MM-DD, so the date picker blocks past days
  const [today] = useState(() => new Date().toLocaleDateString("en-CA"));

  useEffect(() => {
    let ignore = false;
    getJson("/spaces")
      .then((data) => {
        if (!ignore) setSpaces(data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setConfirmation("");

    if (!form.spaceId || !form.date || !form.startTime || !form.endTime) {
      setError("Please fill in every field.");
      return;
    }
    if (form.date < today) {
      setError("The date cannot be in the past.");
      return;
    }
    if (form.endTime <= form.startTime) {
      setError("The end time must be after the start time.");
      return;
    }

    setSending(true);
    try {
      const booking = await postJson(
        "/bookings",
        {
          spaceId: Number(form.spaceId),
          date: form.date,
          startTime: form.startTime,
          endTime: form.endTime,
        },
        token
      );
      setConfirmation(
        `Booked! ${booking.space.name} on ${booking.date} from ${booking.startTime} to ${booking.endTime}.`
      );
      setForm({ spaceId: "", date: "", startTime: "", endTime: "" });
    } catch (err) {
      // for example: "This space is already booked for that time"
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="form-card">
      <h1>Book a study space</h1>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {confirmation && (
        <p className="form-success" role="status">
          {confirmation}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <label className="field">
          <span>Study space</span>
          <select name="spaceId" value={form.spaceId} onChange={handleChange}>
            <option value="">Select a study space</option>
            {spaces.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name} ({space.capacity} {space.capacity === 1 ? "seat" : "seats"})
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Date</span>
          <input type="date" name="date" min={today} value={form.date} onChange={handleChange} />
        </label>

        <label className="field">
          <span>Start time</span>
          <input type="time" name="startTime" value={form.startTime} onChange={handleChange} />
        </label>

        <label className="field">
          <span>End time</span>
          <input type="time" name="endTime" value={form.endTime} onChange={handleChange} />
        </label>

        <button type="submit" disabled={sending}>
          {sending ? "Booking..." : "Request booking"}
        </button>
      </form>
    </div>
  );
}

export default SpaceBookingPage;