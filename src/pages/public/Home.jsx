import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getServices } from "../../api/services";
import { useAuth } from "../../context/AuthContext";
import ServiceCard from "../../components/ServiceCard";
import HeroSlideshow from "../../components/home/HeroSlideshow";
import { CEREMONIES } from "../../components/home/heritage";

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
      <section className="home-hero">
        <div className="home-hero__panel">
          <p className="home-hero__kicker">Ministry of Culture and Arts eServices</p>
          <h1>Register your art, get event permits and apply for grants online.</h1>
          <p className="home-hero__lead">
            For artists and organisers in every province. Apply from your phone or computer, follow
            every step of the review, and download your certificate when it’s ready.
          </p>
          <div className="hero__actions">
            <Link to="/services" className="btn btn--large btn--on-photo">See all services</Link>
            {isLoggedIn
              ? <Link to="/my-applications" className="btn btn--ghost btn--large btn--ghost-on-photo">My applications</Link>
              : <Link to="/register" className="btn btn--ghost btn--large btn--ghost-on-photo">Create an account</Link>}
          </div>
        </div>
        <HeroSlideshow />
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

      <section className="home-section heritage">
        <div className="heritage__intro">
          <h2>Every province, every people</h2>
          <p className="lead">
            Zambia’s ceremonies, music, dance and crafts come from many peoples. This service is for all of
            them, from the Barotse floodplain to the Luangwa valley. Here are a few of the ceremonies held
            across the country.
          </p>
        </div>
        <ul className="heritage__list">
          {CEREMONIES.map((c) => (
            <li key={c.name} className="heritage__item">
              <span className="heritage__name">{c.name}</span>
              <span className="heritage__where">{c.people} · {c.province}</span>
            </li>
          ))}
        </ul>
        <p className="heritage__motto">One Zambia, One Nation</p>
      </section>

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
