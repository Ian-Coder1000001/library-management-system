// Shows a rating as stars, like ★★★★☆ (read only)
function StarRating({ value = 0 }) {
  const filled = Math.round(value);

  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {"★".repeat(filled)}
      {"☆".repeat(5 - filled)}
    </span>
  );
}

export default StarRating;
