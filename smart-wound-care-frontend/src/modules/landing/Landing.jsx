import { Link } from 'react-router-dom';
import './Landing.css';
import heroCareTeamImg from '../../assets/landing/why-consultation.png';
import whyConsultationImg from '../../assets/landing/why-consultation.png';
import serviceWoundCareImg from '../../assets/landing/service-wound-care.jpg';
import serviceDiabetesImg from '../../assets/landing/service-diabetes-support.jpg';
import serviceNeuropathyImg from '../../assets/landing/service-neuropathy.jpg';
import serviceBloodSugarImg from '../../assets/landing/service-blood-sugar.jpg';
import serviceNerveExamImg from '../../assets/landing/service-nerve-exam.jpg';
import serviceCounsellingImg from '../../assets/landing/service-counselling.jpg';

function Landing() {
    return (
        <div className="landing-page">
            {/* ===== NAVBAR ===== */}
            <header className="landing-navbar">
                <div className="landing-nav-container">
                    <div className="landing-brand">
                        <div className="landing-brand-mark">GH</div>
                        <div className="landing-brand-text">
                            <span className="landing-brand-name">GLOBE HOUSE <span>MEDICAL CENTER</span></span>
                        </div>
                    </div>
                    <nav className="landing-nav-links">
                        <a href="#home" className="active">Home</a>
                        <a href="#services">Services</a>
                        <a href="#about">About Us</a>
                        <a href="#roles">For Staff</a>
                        <a href="#contact">Contact</a>
                    </nav>
                    <div className="landing-nav-actions">
                        <Link to="/login" className="btn btn-outline">Staff Login</Link>
                        <Link to="/patient" className="btn btn-coral">
                            Patient Portal
                            <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14" /><path d="M13 5l7 7-7 7" /></svg>
                        </Link>
                    </div>
                </div>
            </header>

            {/* ===== HERO SECTION ===== */}
            <section className="landing-hero" id="home">
                <div className="hero-overlay-grid" aria-hidden="true"></div>
                <div className="landing-hero-container">
                    <div className="hero-content">
                        <span className="hero-eyebrow">Wound Care Center · Galle Branch</span>
                        <h1 className="hero-title">
                            Specialized Wound Care & <br />
                            <span className="hero-title-outline">Diabetes Support.</span>
                        </h1>
                        <p className="hero-description">
                            Compassionate, patient-centered care focused on specialized wound management and diabetic health. Backed by a connected digital clinical record from registration to follow-up.
                        </p>
                        <div className="hero-actions">
                            <Link to="/patient" className="btn btn-coral btn-lg">
                                Patient Portal
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14" /><path d="M13 5l7 7-7 7" /></svg>
                            </Link>
                            <Link to="/login" className="btn btn-outline-light btn-lg">Staff Login</Link>
                        </div>
                    </div>

                    <div className="hero-media">
                        <img src={heroCareTeamImg} alt="Globe House Wound Care Team" className="hero-image" />
                        <div className="social-side-bar">
                            <a href="#contact" aria-label="Facebook">
                                <svg className="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 9H15V6h-1.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.1l.4-3H13v-1.5c0-.28.22-.5.5-.5z" /></svg>
                            </a>
                            <a href="#contact" aria-label="Instagram">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="3.5" /><circle cx="17.3" cy="6.7" r="0.9" fill="currentColor" stroke="none" /></svg>
                            </a>
                            <a href="#contact" aria-label="WhatsApp">
                                <svg className="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.5 0-10 4.5-10 10 0 1.77.47 3.45 1.3 4.9L2 22l5.25-1.38A9.96 9.96 0 0 0 12.04 22c5.5 0 10-4.5 10-10s-4.5-10-10-10zm0 18.17c-1.6 0-3.1-.43-4.4-1.2l-.32-.18-3.1.8.83-3.03-.2-.33a8.14 8.14 0 0 1-1.26-4.36c0-4.5 3.66-8.17 8.17-8.17 2.18 0 4.23.85 5.77 2.4a8.1 8.1 0 0 1 2.39 5.77c0 4.5-3.67 8.17-8.17 8.17z" /></svg>
                            </a>
                        </div>
                    </div>
                </div>

                {/* Highlight Strip */}
                <div className="bottom-feature-bar">
                    <div className="feature-card">
                        <div className="feature-icon">
                            <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                        </div>
                        <div className="feature-text">
                            <h3>24/7 Portal Access</h3>
                            <p>Patients view treatment progress and history online anytime.</p>
                        </div>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">
                            <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" /></svg>
                        </div>
                        <div className="feature-text">
                            <h3>Role-Based Security</h3>
                            <p>Strict data segregation enforced for doctors, nurses, and staff.</p>
                        </div>
                    </div>

                    <div className="feature-card">
                        <div className="feature-icon">
                            <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6" /><path d="M9 15l2 2 4-4" /></svg>
                        </div>
                        <div className="feature-text">
                            <h3>Audit-Ready Records</h3>
                            <p>Consent, clinical updates, and billing logged in real-time.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ===== ABOUT SECTION ===== */}
            <section className="about-section" id="about">
                <div className="about-card">
                    <div className="about-content">
                        <span className="section-eyebrow">About Globe House</span>
                        <h2 className="section-title">
                            Dedicated Care at <br />
                            <span className="text-coral">Globe House Medical.</span>
                        </h2>
                        <p>
                            The Wound Care Center at Globe House Medical Center (Pvt) Ltd, Galle, provides expert wound support, neuropathy management, and blood-sugar screening — all synced across a single digital care platform.
                        </p>

                        <div className="about-check-grid">
                            <div className="check-item">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                                Shared records across care team
                            </div>
                            <div className="check-item">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                                Digital consent & audit logging
                            </div>
                            <div className="check-item">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                                Automated follow-up reminders
                            </div>
                            <div className="check-item">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
                                Role-gated clinical permissions
                            </div>
                        </div>
                    </div>

                    <div className="about-image-wrapper">
                        <div className="dot-pattern"></div>
                        <img src={whyConsultationImg} alt="Doctor consultation at Globe House" className="about-image" />
                        <div className="about-cta-overlay">
                            <Link to="/patient" className="btn btn-coral">
                                Patient Portal
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14" /><path d="M13 5l7 7-7 7" /></svg>
                            </Link>
                            <div className="social-inline">
                                <svg className="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 9H15V6h-1.5C11.57 6 10 7.57 10 9.5V11H8v3h2v7h3v-7h2.1l.4-3H13v-1.5c0-.28.22-.5.5-.5z" /></svg>
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="3.5" /><circle cx="17.3" cy="6.7" r="0.9" fill="currentColor" stroke="none" /></svg>
                                <svg className="icon" viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.5 0-10 4.5-10 10 0 1.77.47 3.45 1.3 4.9L2 22l5.25-1.38A9.96 9.96 0 0 0 12.04 22c5.5 0 10-4.5 10-10s-4.5-10-10-10zm0 18.17c-1.6 0-3.1-.43-4.4-1.2l-.32-.18-3.1.8.83-3.03-.2-.33a8.14 8.14 0 0 1-1.26-4.36c0-4.5 3.66-8.17 8.17-8.17 2.18 0 4.23.85 5.77 2.4a8.1 8.1 0 0 1 2.39 5.77c0 4.5-3.67 8.17-8.17 8.17z" /></svg>
                                <span>@GlobeHouseGalle</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ===== SERVICES SECTION ===== */}
            <section className="services-section" id="services">
                <div className="services-container">
                    <div className="section-header">
                        <div>
                            <span className="section-eyebrow">Our Clinical Services</span>
                            <h2 className="section-title">
                                We Provide <br />
                                <span className="text-coral">The Best Wound Care</span>
                            </h2>
                        </div>
                        <div className="section-header-contact">
                            <div className="contact-callout">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                                <div>
                                    <span className="callout-label">Reception Line</span>
                                    <strong>+94 71 442 8377</strong>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="services-grid">
                        <div className="service-card">
                            <img src={serviceWoundCareImg} alt="Clinician treating a patient's wound" className="service-card-image" />
                            <div className="service-card-body">
                                <h3>Wound Care Management</h3>
                                <p>Comprehensive assessment and ongoing management of chronic and acute wounds, with treatment progress tracked visit over visit.</p>
                            </div>
                        </div>

                        <div className="service-card">
                            <img src={serviceDiabetesImg} alt="Doctor discussing diabetes management with a patient" className="service-card-image" />
                            <div className="service-card-body">
                                <h3>Diabetes Support & Awareness</h3>
                                <p>Dedicated guidance on living with diabetes and preventing complications that lead to severe tissue or foot conditions.</p>
                            </div>
                        </div>

                        <div className="service-card">
                            <img src={serviceNeuropathyImg} alt="Clinician examining a patient's foot for neuropathy" className="service-card-image" />
                            <div className="service-card-body">
                                <h3>Neuropathy Clinic</h3>
                                <p>Specialized evaluation and clinical care for nerve-related complications, a common concern for diabetic patients.</p>
                            </div>
                        </div>

                        <div className="service-card">
                            <img src={serviceBloodSugarImg} alt="Blood glucose meter reading during a screening" className="service-card-image" />
                            <div className="service-card-body">
                                <h3>Blood Sugar Screening</h3>
                                <p>On-site random/fasting blood-sugar (CBS) testing to monitor patient health and catch complications early.</p>
                            </div>
                        </div>

                        <div className="service-card">
                            <img src={serviceNerveExamImg} alt="Doctor performing a nerve examination" className="service-card-image" />
                            <div className="service-card-body">
                                <h3>Nerve Examinations</h3>
                                <p>In-depth peripheral nerve assessments and care advice provided as part of routine wound and diabetic management.</p>
                            </div>
                        </div>

                        <div className="service-card">
                            <img src={serviceCounsellingImg} alt="Doctor counselling a patient" className="service-card-image" />
                            <div className="service-card-body">
                                <h3>Patient Counselling</h3>
                                <p>Empathetic, one-on-one medical counselling to help patients understand lifestyle adjustments and treatment steps.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ===== STAFF ROLES SECTION ===== */}
            <section className="roles-section" id="roles">
                <div className="roles-container">
                    <div className="roles-header">
                        <span className="section-eyebrow">Internal Platform</span>
                        <h2 className="section-title">A Dedicated Workspace for Every Role</h2>
                        <p>Streamlined clinical interfaces tailored specifically to each team member's responsibilities.</p>
                    </div>

                    <div className="roles-grid">
                        <div className="role-card">
                            <div className="role-icon">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
                            </div>
                            <h3>Receptionist</h3>
                            <p>Registers patients, manages appointment queues, and handles front-desk intake.</p>
                        </div>

                        <div className="role-card">
                            <div className="role-icon">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 3v5a4 4 0 0 0 8 0V3" /><path d="M10 13v2a6 6 0 0 0 12 0v-2" /><circle cx="20" cy="10" r="2" /></svg>
                            </div>
                            <h3>Doctor</h3>
                            <p>Conducts clinical assessments, updates electronic medical records, and issues treatment plans.</p>
                        </div>

                        <div className="role-card">
                            <div className="role-icon">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
                            </div>
                            <h3>Nurse</h3>
                            <p>Performs wound dressings, manages consent documentation, and updates treatment logs.</p>
                        </div>

                        <div className="role-card">
                            <div className="role-icon">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="2" width="16" height="20" rx="1" /><path d="M9 22v-4h6v4M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1" /></svg>
                            </div>
                            <h3>Branch Manager</h3>
                            <p>Oversees branch operations, financial billing approvals, and administrative reports.</p>
                        </div>

                        <div className="role-card">
                            <div className="role-icon">
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
                            </div>
                            <h3>Administrator</h3>
                            <p>Manages user accounts, configures role-based access control, and views system logs.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ===== STATS STRIP ===== */}
            <section className="stats-banner">
                <div className="stats-container">
                    <div className="stat-item">
                        <strong>5</strong>
                        <span>Care Roles Supported</span>
                    </div>
                    <div className="stat-item">
                        <strong>1</strong>
                        <span>Unified Electronic Record</span>
                    </div>
                    <div className="stat-item">
                        <strong>24/7</strong>
                        <span>Patient Portal Access</span>
                    </div>
                    <div className="stat-item">
                        <strong>100%</strong>
                        <span>Audit-Logged Data Access</span>
                    </div>
                </div>
            </section>

            {/* ===== FOOTER ===== */}
            <footer className="landing-footer" id="contact">
                <div className="footer-container">
                    <div className="footer-grid">
                        <div className="footer-brand-col">
                            <div className="landing-brand">
                                <div className="landing-brand-mark">GH</div>
                                <div className="landing-brand-text">
                                    <span className="landing-brand-name">GLOBE HOUSE <span>MEDICAL CENTER</span></span>
                                </div>
                            </div>
                            <p>Wound Care Center – Globe House Medical Center (Pvt) Ltd. Providing specialized wound care, diabetes guidance, neuropathy consultations, and nerve health care in Galle.</p>
                        </div>

                        <div className="footer-col">
                            <h4>Platform Navigation</h4>
                            <ul>
                                <li><a href="#services">Services</a></li>
                                <li><a href="#about">About Us</a></li>
                                <li><a href="#roles">For Staff</a></li>
                                <li><Link to="/patient">Patient Portal</Link></li>
                            </ul>
                        </div>

                        <div className="footer-col">
                            <h4>Access Portals</h4>
                            <ul>
                                <li><Link to="/login">Staff System Login</Link></li>
                                <li><a href="#contact">Contact Front Desk</a></li>
                            </ul>
                        </div>

                        <div className="footer-col footer-contact-col">
                            <h4>Galle Center Location</h4>
                            <p>
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>
                                294 Wakwella Road, Galle 80000, Sri Lanka
                            </p>
                            <p>
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" /></svg>
                                +94 71 442 8377
                            </p>
                            <p className="contact-sub">+94 76 742 1526 · +94 91 224 8076</p>
                            <p>
                                <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
                                7:30 AM–12:30 PM & 5:00 PM–8:30 PM
                            </p>
                        </div>
                    </div>

                    <div className="footer-bottom">
                        <p>© {new Date().getFullYear()} Globe House Medical Center (Pvt) Ltd, Galle. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}

export default Landing;