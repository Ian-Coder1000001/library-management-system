// Five stars the user can click to choose a rating
function StarInput({ value, onChange }) {
  return (
    <div className="star-input" role="group" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={star <= value ? "star on" : "star"}
          aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
          aria-pressed={star === value}
          onClick={() => onChange(star)}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default StarInput;
