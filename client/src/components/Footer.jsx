import { Link } from "react-router-dom";

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <p>
          <span className="sdg-badge">SDG 4</span> Supporting UN Sustainable Development Goal 4: Quality Education
        </p>
        <p>
          <Link to="/about">About this project</Link> &middot; &copy; 2026 Library Catalog
        </p>
      </div>
    </footer>
  );
}

export default Footer;
