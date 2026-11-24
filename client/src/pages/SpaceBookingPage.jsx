import { useState } from "react";

// Hardcoded for now. The real list comes from the backend next week.
const SPACES = [
  { id: "1", name: "Room A (4 seats)" },
  { id: "2", name: "Room B (8 seats)" },
  { id: "3", name: "Quiet study pod (1 seat)" },
];

function SpaceBookingPage() {
  const [form, setForm] = useState({ spaceId: "", date: "", startTime: "", endTime: "" });
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  // today as YYYY-MM-DD, so the date picker blocks past days
  const [today] = useState(() => new Date().toLocaleDateString("en-CA"));

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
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

    // Next week this will be sent to the API. For now we only show a summary.
    const space = SPACES.find((s) => s.id === form.spaceId);
    setConfirmation(
      `Request ready: ${space.name} on ${form.date} from ${form.startTime} to ${form.endTime}. ` +
        "It will be sent to the library once the booking server is connected."
    );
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
            {SPACES.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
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

        <button type="submit">Request booking</button>
      </form>
    </div>
  );
}

export default SpaceBookingPage;