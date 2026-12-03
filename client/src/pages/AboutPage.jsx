import { Link } from "react-router-dom";

function AboutPage() {
  return (
    <article className="about">
      <h1>About this project</h1>
      <p>
        Library Catalog is a library management system. It helps people find and borrow books and
        book quiet study spaces, and it gives librarians the tools to run the library from one place.
      </p>

      <h2>
        <span className="sdg-badge">SDG 4</span> Quality Education
      </h2>
      <p>
        The project supports the United Nations Sustainable Development Goal 4: to ensure inclusive
        and equitable quality education and promote lifelong learning opportunities for all.
        Libraries are one of the few places where anyone can learn for free, so a library that is
        easy to search, easy to borrow from and easy to book a space in helps more people learn.
      </p>

      <h2>How each feature helps</h2>
      <ul className="about-list">
        <li>
          <strong>Search and filters</strong> let anyone find a book by title, author or genre, so
          knowledge is easier to reach.
        </li>
        <li>
          <strong>The reading list</strong> lets people plan what they want to learn next. It is
          saved on their device, and it joins their account when they log in.
        </li>
        <li>
          <strong>Borrow requests</strong> share a limited number of copies fairly. Librarians
          approve and track each loan, and late fines (worked out by the server) encourage books to
          come back so the next reader can use them.
        </li>
        <li>
          <strong>Study space booking</strong> gives learners a quiet place to study. The server
          refuses a booking that overlaps another, so nobody loses their space.
        </li>
        <li>
          <strong>Reviews and star ratings</strong> let readers recommend books to each other.
        </li>
        <li>
          <strong>Librarian tools</strong> let staff manage books, requests and bookings.
        </li>
      </ul>

      <h2>Built with</h2>
      <p>
        NestJS, PostgreSQL and Prisma on the backend, and React with Vite on the front end. The
        project has unit and end-to-end tests for the riskiest logic: role checks, booking
        conflicts and fines.
      </p>

      <p>
        <Link to="/">Start browsing the catalog</Link>
      </p>
    </article>
  );
}

export default AboutPage;
