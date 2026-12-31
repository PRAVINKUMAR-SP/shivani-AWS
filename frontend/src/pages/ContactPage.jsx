import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { toast } from 'react-toastify';
import Seo from '../components/Seo';
import { trackEvent } from '../utils/analytics';
import { buildBreadcrumbSchema, buildLocalBusinessContactSchema } from '../utils/seoSchemas';

const ContactInfo = ({ icon: Icon, title, content, href }) => (
  <div className="flex items-start gap-4">
    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center flex-shrink-0 mt-0.5">
      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
    </div>
    <div className="min-w-0">
      <h3 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg mb-1">{title}</h3>
      {href ? (
        <a href={href} className="inline-flex items-center min-h-[40px] py-1.5 -my-1 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 text-sm leading-relaxed break-words transition-colors font-medium">
          {content}
        </a>
      ) : (
        <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed max-w-sm">{content}</p>
      )}
    </div>
  </div>
);

const ContactPage = () => {
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subject') || '';

  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', subject: initialSubject, message: ''
  });
  const [status, setStatus] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('Sending...');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        trackEvent('submit_contact', { subject: formData.subject || 'General' });
        toast.success('Message sent successfully!');
        setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
        setStatus('Sent!');
      } else {
        const errText = await res.text();
        toast.error('Failed to send message: ' + errText);
        setStatus('Error');
      }
    } catch {
      toast.error('Error connecting to server.');
      setStatus('Error');
    }
  };

  return (
    <div className="bg-[#f8fafc] dark:bg-[#0f172a] py-8 sm:py-16 px-4 flex justify-center items-center transition-colors duration-300 min-h-[calc(100vh-80px)]">
      <Seo
        title="Contact Shivani Technologies Chennai | Hiring &amp; Support"
        description="Contact Shivani Technologies in Villivakkam, Chennai (+91 97907 04999) for IT services, employer hiring partnerships, and job seeker support."
        path="/contact"
        jsonLd={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Contact Us', path: '/contact' },
          ]),
          buildLocalBusinessContactSchema(),
        ]}
      />
      <div className="max-w-6xl w-full grid lg:grid-cols-2 gap-8 sm:gap-14 items-start">
        {/* Left Column */}
        <div className="space-y-6 sm:space-y-8">
          <div className="space-y-2.5 sm:space-y-4">
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">
              Get in <span className="text-indigo-600 dark:text-indigo-400">Touch</span>
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-lg leading-relaxed max-w-md">
              Have a question about our platform, pricing, or looking to partner with us? Our dedicated support team is here to help you every step of the way.
            </p>
          </div>

          <div className="space-y-5 sm:space-y-7 pt-1 sm:pt-3">
            <ContactInfo
              icon={MapPin}
              title="Our Location"
              content="Shivani Technologies, old No.36, New No.109, Third Floor, No.3C MTH Road, DL Complex, Villivakkam, Chennai-600 049"
            />
            <ContactInfo
              icon={Mail}
              title="Email Us"
              content="Hr@shivanitech.in"
              href="mailto:Hr@shivanitech.in"
            />
            <ContactInfo
              icon={Phone}
              title="Call Support"
              content="+91 97907 04999"
              href="tel:+919790704999"
            />
          </div>
        </div>

        {/* Right Column */}
        <div className="card p-5 sm:p-8 md:p-10 shadow-lg border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl">
          <form className="space-y-4 sm:space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Your Name *</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required className="input-field" placeholder="John Doe" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address *</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} required className="input-field" placeholder="john@example.com" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Phone Number *</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required className="input-field" placeholder="9876543210" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Subject</label>
              <input type="text" name="subject" value={formData.subject} onChange={handleChange} className="input-field" placeholder="Business Inquiry" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Message *</label>
              <textarea name="message" value={formData.message} onChange={handleChange} required rows="4" className={`${inputClassFix()} resize-none`} placeholder="Tell us about your project requirements..."></textarea>
            </div>

            <button type="submit" disabled={status === 'Sending...'} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 min-h-[46px] rounded-xl flex items-center justify-center transition-colors disabled:opacity-50 text-sm sm:text-base shadow-md">
              {status === 'Sending...' ? 'Sending...' : 'Send Message'}
              {status !== 'Sending...' && <Send className="w-4 h-4 ml-2" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

function inputClassFix() {
  return 'input-field';
}

export default ContactPage;
