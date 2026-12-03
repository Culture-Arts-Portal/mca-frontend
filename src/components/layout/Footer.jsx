import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="pattern-band pattern-band--thin" aria-hidden="true" />
      <div className="container footer__grid">
        <div>
          <p className="footer__name">Ministry of Culture and Arts</p>
          <p>Lusaka, Republic of Zambia</p>
        </div>
        <nav aria-label="Footer">
          <ul className="footer__links">
            <li><Link to="/services">Services</Link></li>
            <li><Link to="/my-applications">My applications</Link></li>
            <li><Link to="/staff/login">Staff login</Link></li>
          </ul>
        </nav>
        <p className="footer__note">Student learning project. Not an official government website.</p>
      </div>
    </footer>
  );
}
