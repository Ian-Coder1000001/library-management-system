import { Link, NavLink, useNavigate } from "react-router-dom";
import { useReadingList } from "../context/ReadingListContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function Navbar() {
  const { readingList, switchToGuest } = useReadingList();
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    switchToGuest();
    navigate("/");
  }

  return (
    <header className="site-header">
      <nav className="container nav">
        <Link to="/" className="logo">
          Library Catalog
        </Link>

        <div className="nav-links">
          <NavLink to="/" end>
            Catalog
          </NavLink>
          <NavLink to="/reading-list">
            Reading list <span className="count-badge">{readingList.length}</span>
          </NavLink>
          <NavLink to="/book-space">Book a space</NavLink>

          {token && <NavLink to="/my-requests">My requests</NavLink>}

          {user?.role === "LIBRARIAN" && (
            <>
              <NavLink to="/admin/books">Manage books</NavLink>
              <NavLink to="/admin/borrow-requests">Manage requests</NavLink>
              <NavLink to="/admin/bookings">Manage bookings</NavLink>
            </>
          )}

          {token ? (
            <>
              <span className="greeting">Hi, {user?.name}</span>
              <button className="secondary" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
