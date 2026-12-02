import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { postJson } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useReadingList } from "../context/ReadingListContext.jsx";

function ReadingListPage() {
  const { readingList, dispatch } = useReadingList();
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);

  // sends one borrow request for every book in the list
  async function requestAll() {
    if (!token) {
      navigate("/login", { state: { from: location } });
      return;
    }

    setBusy(true);
    const outcomes = [];
    for (const book of readingList) {
      try {
        await postJson("/borrow-requests", { bookId: book.id }, token);
        outcomes.push({ id: book.id, ok: true, text: `Requested: ${book.title}` });
        // it has been requested, so it can leave the reading list
        dispatch({ type: "REMOVE_BOOK", payload: book.id });
      } catch (err) {
        outcomes.push({ id: book.id, ok: false, text: `${book.title}: ${err.message}` });
      }
    }
    setResults(outcomes);
    setBusy(false);
  }

  const resultList = results.length > 0 && (
    <ul className="result-list">
      {results.map((result) => (
        <li key={result.id} className={result.ok ? "form-success" : "form-error"}>
          {result.text}
        </li>
      ))}
    </ul>
  );

  if (readingList.length === 0) {
    return (
      <>
        {resultList}
        <div className="state-box">
          <h2>Your reading list is empty</h2>
          <p>Open a book in the catalog and add it to your list.</p>
          <Link to="/">Browse the catalog</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="list-header">
        <h1>My reading list ({readingList.length})</h1>
        <div className="button-row">
          <button onClick={requestAll} disabled={busy}>
            {busy ? "Sending..." : "Request to borrow all"}
          </button>
          <button className="secondary" onClick={() => dispatch({ type: "CLEAR_LIST" })}>
            Clear list
          </button>
        </div>
      </div>

      {resultList}

      <ul className="reading-list">
        {readingList.map((book) => (
          <li key={book.id} className="reading-item">
            <div>
              <Link to={`/books/${book.id}`}>
                <strong>{book.title}</strong>
              </Link>
              <div className="author">{book.author}</div>
            </div>
            <button
              className="danger"
              onClick={() => dispatch({ type: "REMOVE_BOOK", payload: book.id })}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export default ReadingListPage;