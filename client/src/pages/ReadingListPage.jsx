import { Link } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext.jsx";

function ReadingListPage() {
  const { readingList, dispatch } = useReadingList();

  if (readingList.length === 0) {
    return (
      <div className="state-box">
        <h2>Your reading list is empty</h2>
        <p>Open a book in the catalog and add it to your list.</p>
        <Link to="/">Browse the catalog</Link>
      </div>
    );
  }

  return (
    <>
      <div className="list-header">
        <h1>My reading list ({readingList.length})</h1>
        <button className="secondary" onClick={() => dispatch({ type: "CLEAR_LIST" })}>
          Clear list
        </button>
      </div>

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