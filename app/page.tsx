import RegistrationForm from './registration-form';
import { courseConfig } from '../lib/config';

export default function Home() {
  return (
    <main className="page-shell">
      <nav className="nav"><div className="brand-mark">TN</div><span>THOK NAATH</span><span className="nav-note">LEARNER PORTAL</span></nav>
      <section className="hero">
        <div className="eyebrow"><span className="live-dot" /> ENROLMENT IS OPEN</div>
        <h1>Start learning<br /><em>Thok Naath.</em></h1>
        <p className="hero-copy">Take the next step in learning the Nuer language. Complete the form below and we’ll send your registration and course information directly to your email.</p>
        <div className="course-chip"><span className="chip-icon">✦</span><span>{courseConfig.courseName}</span><span className="chip-divider">|</span><span>Online classes</span></div>
      </section>
      <section className="form-layout">
        <div className="form-intro"><p className="section-kicker">REGISTRATION FORM</p><h2>Your learning journey<br />starts here.</h2><p>Enter your correct details so we can contact you and send your class information.</p><div className="secure-note"><span>🔒</span><span>Your information is used only for course registration and communication.</span></div></div>
        <RegistrationForm />
      </section>
      <footer><span>© {new Date().getFullYear()} Thok Naath Learning</span><span>Learn • Connect • Communicate</span></footer>
    </main>
  );
}
