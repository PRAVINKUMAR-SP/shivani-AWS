import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MapPin, Phone, Mail, Download } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { trackEvent } from '../utils/analytics';

const LinkedinIcon = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const Footer = () => {
  const location = useLocation();
  const isDashboardRoute = location.pathname.includes('-dashboard');
  const hasMobileBottomBar =
    isDashboardRoute ||
    /^\/jobs\/\d+/.test(location.pathname);

  return (
    <footer className={`bg-[#0f172a] text-slate-300 pt-8 sm:pt-10 px-4 border-t border-slate-800 mt-auto ${hasMobileBottomBar ? 'pb-24 lg:pb-8' : 'pb-8'} ${isDashboardRoute ? 'lg:pl-64' : ''}`}>
      <div className={`max-w-7xl mx-auto ${isDashboardRoute ? 'lg:px-4' : ''}`}>
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 mb-8">
        {/* Column 1: Brand & About */}
        <div className="col-span-2 lg:col-span-1 space-y-4">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo.webp" alt="Shivani Technologies Logo" width="40" height="40" loading="lazy" decoding="async" className="h-10 w-10 rounded-full" />
            <span className="text-lg sm:text-[1.3rem] font-black text-white tracking-tight">SHIVANI TECHNOLOGIES</span>
          </Link>
          <p className="text-sm leading-relaxed text-slate-400">
            Empowering careers and connecting top talent with industry-leading companies globally. Your dream job is just a click away.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://www.linkedin.com/in/ashokthekumar?utm_source=share_via&utm_content=profile&utm_medium=member_android"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="w-10 h-10 rounded-full bg-slate-800/80 hover:bg-[#3b82f6] flex items-center justify-center text-slate-300 hover:text-white transition-all duration-300"
            >
              <LinkedinIcon width="16" height="16" />
            </a>
            {!Capacitor.isNativePlatform() && (
              <a
                href="/shivani-app.apk"
                download="ShivaniTech.apk"
                onClick={() => trackEvent('download_app', { source: 'footer' })}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Get Android App
              </a>
            )}
          </div>
        </div>

        {/* Column 2: Quick Links */}
        <div className="lg:ml-8">
          <h4 className="text-white font-bold mb-2 sm:mb-3 tracking-wider text-xs sm:text-sm uppercase">Quick Links</h4>
          <ul className="space-y-0.5 sm:space-y-1 text-sm text-slate-400">
            <li><Link to="/" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Home</Link></li>
            <li><Link to="/jobs" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Explore Jobs</Link></li>
            <li><Link to="/career-guides" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Career Guides</Link></li>
            <li><Link to="/companies" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Top Companies</Link></li>
            <li><Link to="/services" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Our Services</Link></li>
            <li><Link to="/financial" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Financial Tools</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Help &amp; Contact</Link></li>
          </ul>
        </div>

        {/* Column 3: Chennai Hubs & Career Tracks */}
        <div>
          <h4 className="text-white font-bold mb-2 sm:mb-3 tracking-wider text-xs sm:text-sm uppercase">IT Jobs in Chennai</h4>
          <ul className="space-y-0.5 sm:space-y-1 text-sm text-slate-400">
            <li><Link to="/it-jobs-in-chennai" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">IT Jobs in Chennai</Link></li>
            <li><Link to="/jobs-in-chennai" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Jobs in Chennai</Link></li>
            <li><Link to="/fresher-jobs-in-chennai" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Freshers Jobs in Chennai</Link></li>
            <li><Link to="/software-developer-jobs-in-chennai" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Software Developer Jobs</Link></li>
            <li><Link to="/java-developer-jobs-in-chennai" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Java &amp; Spring Boot Jobs</Link></li>
            <li><Link to="/react-developer-jobs-in-chennai" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">React &amp; Full Stack Jobs</Link></li>
            <li><Link to="/python-developer-jobs-in-chennai" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">Python &amp; QA Testing Jobs</Link></li>
            <li><Link to="/jobs-in-omr-chennai" className="hover:text-white transition-colors inline-flex items-center min-h-[38px] py-1.5">OMR, Guindy &amp; Tambaram Hubs</Link></li>
          </ul>
        </div>

        {/* Column 4: Contact Us */}
        <div className="col-span-2 lg:col-span-1">
          <h4 className="text-white font-bold mb-2 sm:mb-3 tracking-wider text-xs sm:text-sm uppercase">Contact Us</h4>
          <ul className="space-y-1 sm:space-y-1.5 text-sm text-slate-400">
            <li className="flex items-start gap-2.5 py-1">
              <MapPin className="w-4 h-4 text-blue-500 flex-shrink-0 mt-1" />
              <span className="leading-relaxed">Shivani Technologies, old No.36, New No.109, Third Floor, No.3C MTH Road, DL Complex, Villivakkam, Chennai - 600049</span>
            </li>
            <li>
              <a href="tel:+919790704999" className="flex items-center gap-2.5 hover:text-white transition-colors min-h-[38px] py-1.5">
                <Phone className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <span>+91 97907 04999</span>
              </a>
            </li>
            <li>
              <a href="tel:04426170051" className="flex items-center gap-2.5 hover:text-white transition-colors min-h-[38px] py-1.5">
                <Phone className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <span>044-26170051</span>
              </a>
            </li>
            <li>
              <a href="mailto:Hr@shivanitech.in" className="flex items-center gap-2.5 hover:text-white transition-colors min-h-[38px] py-1.5">
                <Mail className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <span>Hr@shivanitech.in</span>
              </a>
            </li>
          </ul>
        </div>
        </div>

        <div className="pt-5 border-t border-slate-800/80 flex flex-col md:flex-row items-center justify-center gap-3 text-xs sm:text-[13px] text-slate-500 uppercase tracking-wider text-center">
          <p>© 2026 Shivani Technologies. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
