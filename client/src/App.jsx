import { Routes, Route, Link } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ReadingListProvider } from "./context/ReadingListContext.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import HomePage from "./pages/HomePage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import BookDetail from "./pages/BookDetail.jsx";
import ReadingListPage from "./pages/ReadingListPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import SpaceBookingPage from "./pages/SpaceBookingPage.jsx";
import MyRequestsPage from "./pages/MyRequestsPage.jsx";
import AdminBooksPage from "./pages/AdminBooksPage.jsx";
import AdminBorrowRequestsPage from "./pages/AdminBorrowRequestsPage.jsx";
import AdminBookingsPage from "./pages/AdminBookingsPage.jsx";

function App() {
  return (
    <AuthProvider>
      <ReadingListProvider>
        <Navbar />

        <main className="container">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/books/:id" element={<BookDetail />} />
            <Route path="/reading-list" element={<ReadingListPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/book-space"
              element={
                <ProtectedRoute>
                  <SpaceBookingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-requests"
              element={
                <ProtectedRoute>
                  <MyRequestsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/books"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminBooksPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/borrow-requests"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminBorrowRequestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute role="LIBRARIAN">
                  <AdminBookingsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="*"
              element={
                <div className="state-box">
                  <h2>Page not found</h2>
                  <Link to="/">Back to the catalog</Link>
                </div>
              }
            />
          </Routes>
        </main>

        <Footer />
      </ReadingListProvider>
    </AuthProvider>
  );
}

export default App;
