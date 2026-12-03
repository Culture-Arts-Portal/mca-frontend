import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getServices } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import ServiceCard from "../../components/ServiceCard";
import heroLarge from "../../assets/kuomboka-1440.jpg";
import heroSmall from "../../assets/kuomboka-800.jpg";

// The journey every service follows, from the citizen's side.
const STEPS = [
  { title: "Create an account", text: "Your name, email and a password. It takes a minute." },
  { title: "Fill in the form", text: "Upload your documents and sign with your name. Save as you go." },
  { title: "Track it", text: "See each review step, and answer if an officer asks for changes." },
  { title: "Pay and download", text: "Pay once it’s approved, then download your permit or certificate." },
];

export default function Home() {
  const { isLoggedIn } = useAuth();
  const [services, setServices] = useState([]);

  // The services section simply stays hidden if the list can't load.
  useEffect(() => {
    getServices().then(setServices).catch(() => setServices([]));
  }, []);

  return (
    <>
      <section
        className="home-hero"
        style={{ "--hero-lg": `url(${heroLarge})`, "--hero-sm": `url(${heroSmall})` }}
      >
        <div className="home-hero__inner container">
          <p className="home-hero__kicker">Ministry of Culture and Arts eServices</p>
          <h1>Register your art, get event permits and apply for grants online.</h1>
          <p className="home-hero__lead">
            Apply from your phone or computer, follow every step of the review, and download your
            certificate when it’s ready. No queues, no paper forms.
          </p>
          <div className="hero__actions">
            <Link to="/services" className="btn btn--large btn--on-photo">See all services</Link>
            {isLoggedIn
              ? <Link to="/my-applications" className="btn btn--ghost btn--large btn--ghost-on-photo">My applications</Link>
              : <Link to="/register" className="btn btn--ghost btn--large btn--ghost-on-photo">Create an account</Link>}
          </div>
        </div>
        {/* CC BY-SA 4.0: the credit must stay with the photo */}
        <p className="home-hero__credit">
          The Nalikwanda at the Kuomboka ceremony, Mongu. Photo:{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Kumboka_Ceremony_in_Mongu_04.jpg" target="_blank" rel="noreferrer">
            Chise95
          </a>
          ,{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
        </p>
      </section>

      {services.length > 0 && (
        <section className="home-section">
          <div className="home-section__head">
            <h2>Services</h2>
            <Link to="/services">All services</Link>
          </div>
          <ul className="svc-grid">
            {services.map((service) => <ServiceCard key={service.id} service={service} />)}
          </ul>
        </section>
      )}

      <section className="home-section">
        <h2>How it works</h2>
        <ol className="journey">
          {STEPS.map((step) => (
            <li key={step.title} className="journey__step">
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
