import { useState, useEffect } from "react";
import { getJson, postJson, patchJson, deleteJson } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const EMPTY_FORM = { title: "", author: "", isbn: "", totalCopies: "1", genreId: "" };

function AdminBooksPage() {
  const { token } = useAuth();
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState("loading"); // loading, error or success
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null); // null means we are adding a new book
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    getJson("/genres")
      .then((data) => {
        if (!ignore) setGenres(data);
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    getJson(`/books?page=${page}&limit=10`)
      .then((result) => {
        if (ignore) return;
        setBooks(result.data);
        setTotalPages(result.totalPages || 1);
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
  }, [page, attempt]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  function startEditing(book) {
    setEditingId(book.id);
    setForm({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      totalCopies: String(book.totalCopies),
      genreId: String(book.genreId),
    });
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function stopEditing() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice(null);

    if (!form.title.trim() || !form.author.trim() || !form.isbn.trim() || !form.genreId) {
      setNotice({ type: "error", text: "Please fill in the title, author, ISBN and genre." });
      return;
    }
    if (Number(form.totalCopies) < 1) {
      setNotice({ type: "error", text: "There must be at least 1 copy." });
      return;
    }

    const payload = {
      title: form.title.trim(),
      author: form.author.trim(),
      isbn: form.isbn.trim(),
      totalCopies: Number(form.totalCopies),
      genreId: Number(form.genreId),
    };

    setBusy(true);
    try {
      if (editingId) {
        await patchJson(`/books/${editingId}`, payload, token);
        setNotice({ type: "success", text: `"${payload.title}" was updated.` });
      } else {
        await postJson("/books", payload, token);
        setNotice({ type: "success", text: `"${payload.title}" was added.` });
      }
      stopEditing();
      setAttempt(attempt + 1);
    } catch (err) {
      // for example: "A book with that ISBN already exists"
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(book) {
    if (!window.confirm(`Delete "${book.title}"?`)) return;

    setNotice(null);
    try {
      await deleteJson(`/books/${book.id}`, token);
      setNotice({ type: "success", text: `"${book.title}" was deleted.` });
      if (editingId === book.id) stopEditing();
      setAttempt(attempt + 1);
    } catch (err) {
      // for example: "This book has borrow history and cannot be deleted"
      setNotice({ type: "error", text: err.message });
    }
  }

  return (
    <>
      <h1>Manage books</h1>

      {notice && (
        <p className={notice.type === "success" ? "form-success" : "form-error"} role={notice.type === "error" ? "alert" : "status"}>
          {notice.text}
        </p>
      )}

      <form className="form-card wide" onSubmit={handleSubmit} noValidate>
        <h2>{editingId ? "Edit book" : "Add a book"}</h2>

        <label className="field">
          <span>Title</span>
          <input type="text" name="title" value={form.title} onChange={handleChange} />
        </label>
        <label className="field">
          <span>Author</span>
          <input type="text" name="author" value={form.author} onChange={handleChange} />
        </label>
        <label className="field">
          <span>ISBN</span>
          <input type="text" name="isbn" value={form.isbn} onChange={handleChange} />
        </label>
        <label className="field">
          <span>Total copies</span>
          <input type="number" name="totalCopies" min="1" value={form.totalCopies} onChange={handleChange} />
        </label>
        <label className="field">
          <span>Genre</span>
          <select name="genreId" value={form.genreId} onChange={handleChange}>
            <option value="">Choose a genre</option>
            {genres.map((genre) => (
              <option key={genre.id} value={genre.id}>
                {genre.name}
              </option>
            ))}
          </select>
        </label>

        <div className="button-row">
          <button type="submit" disabled={busy}>
            {editingId ? "Save changes" : "Add book"}
          </button>
          {editingId && (
            <button type="button" className="secondary" onClick={stopEditing}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {status === "loading" && <p role="status">Loading books...</p>}

      {status === "error" && (
        <div className="state-box">
          <button onClick={() => { setStatus("loading"); setAttempt(attempt + 1); }}>Try again</button>
        </div>
      )}

      {status === "success" && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Genre</th>
                  <th>ISBN</th>
                  <th>Copies</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {books.map((book) => (
                  <tr key={book.id}>
                    <td>
                      <strong>{book.title}</strong>
                      <div className="author">{book.author}</div>
                    </td>
                    <td>{book.genre?.name}</td>
                    <td>{book.isbn}</td>
                    <td>
                      {book.availableCopies} / {book.totalCopies}
                    </td>
                    <td className="actions">
                      <button className="small secondary" onClick={() => startEditing(book)}>
                        Edit
                      </button>
                      <button className="small danger" onClick={() => handleDelete(book)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button onClick={() => { setStatus("loading"); setPage(page - 1); }} disabled={page <= 1}>
                Previous
              </button>
              <span>
                Page {page} of {totalPages}
              </span>
              <button onClick={() => { setStatus("loading"); setPage(page + 1); }} disabled={page >= totalPages}>
                Next
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export default AdminBooksPage;
