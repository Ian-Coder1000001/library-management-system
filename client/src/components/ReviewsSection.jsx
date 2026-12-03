import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getJson, postJson, deleteJson } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import StarRating from "./StarRating.jsx";
import StarInput from "./StarInput.jsx";

function ReviewsSection({ bookId }) {
  const { token, user } = useAuth();
  const [data, setData] = useState({ average: 0, count: 0, reviews: [] });
  const [status, setStatus] = useState("loading"); // loading, error or success
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }
  const [sending, setSending] = useState(false);
  const [attempt, setAttempt] = useState(0); // bump to load the reviews again

  useEffect(() => {
    let ignore = false;

    getJson(`/books/${bookId}/reviews`)
      .then((result) => {
        if (ignore) return;
        setData(result);
        setStatus("success");
      })
      .catch(() => {
        if (!ignore) setStatus("error");
      });

    return () => {
      ignore = true;
    };
  }, [bookId, attempt]);

  // has the logged-in user already reviewed this book?
  const myReview = user ? data.reviews.find((review) => review.user?.id === user.id) : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice(null);

    if (rating === 0) {
      setNotice({ type: "error", text: "Please choose a star rating." });
      return;
    }

    setSending(true);
    try {
      await postJson(
        `/books/${bookId}/reviews`,
        { rating, comment: comment.trim() || undefined },
        token
      );
      setRating(0);
      setComment("");
      setNotice({ type: "success", text: "Thank you for your review!" });
      setAttempt(attempt + 1);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(reviewId) {
    setNotice(null);
    try {
      await deleteJson(`/reviews/${reviewId}`, token);
      setAttempt(attempt + 1);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  }

  return (
    <section className="reviews">
      <h2>Reviews</h2>

      {status === "loading" && <p role="status">Loading reviews...</p>}
      {status === "error" && <p role="alert">Could not load the reviews.</p>}

      {status === "success" && (
        <>
          <p className="rating-summary">
            {data.count === 0 ? (
              "No reviews yet. Be the first!"
            ) : (
              <>
                <StarRating value={data.average} /> <strong>{data.average}</strong> out of 5 ({data.count}{" "}
                {data.count === 1 ? "review" : "reviews"})
              </>
            )}
          </p>

          {notice && (
            <p className={notice.type === "success" ? "form-success" : "form-error"} role={notice.type === "error" ? "alert" : "status"}>
              {notice.text}
            </p>
          )}

          {!token && (
            <p>
              <Link to="/login">Log in</Link> to write a review.
            </p>
          )}

          {token && !myReview && (
            <form className="review-form" onSubmit={handleSubmit}>
              <h3>Write a review</h3>
              <StarInput value={rating} onChange={setRating} />
              <label className="field">
                <span>Comment (optional)</span>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </label>
              <button type="submit" disabled={sending}>
                {sending ? "Sending..." : "Submit review"}
              </button>
            </form>
          )}

          <ul className="review-list">
            {data.reviews.map((review) => (
              <li key={review.id} className="review">
                <div className="review-head">
                  <strong>{review.user?.name}</strong>
                  <StarRating value={review.rating} />
                  <span className="author">{new Date(review.createdAt).toLocaleDateString()}</span>
                </div>
                {review.comment && <p>{review.comment}</p>}
                {(review.user?.id === user?.id || user?.role === "LIBRARIAN") && (
                  <button className="small secondary" onClick={() => handleDelete(review.id)}>
                    Delete review
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default ReviewsSection;
