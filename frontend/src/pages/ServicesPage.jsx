import React from 'react';
import { Users, Award, BookOpen, FileText, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { buildBreadcrumbSchema, buildOrganizationSchema } from '../utils/seoSchemas';

const ServiceCard = ({ title, description, icon: Icon, colorClass, price, actionText, linkTo }) => (
  <div className="bg-white dark:bg-slate-800 p-5 sm:p-8 flex flex-col items-start text-left border border-slate-200/80 dark:border-slate-700 rounded-2xl shadow-[0_4px_16px_rgb(0,0,0,0.04)] hover:shadow-[0_10px_28px_rgb(0,0,0,0.08)] sm:hover:-translate-y-1 transition-[transform,box-shadow,border-color] duration-200 ease-out">
    <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center mb-4 sm:mb-6 ${colorClass}`}>
      <Icon className="w-6 h-6 sm:w-7 sm:h-7" />
    </div>
    <h3 className="text-lg sm:text-[19px] font-bold text-slate-900 dark:text-white mb-2 sm:mb-3 tracking-tight">{title}</h3>
    <p className="text-slate-500 dark:text-slate-400 leading-relaxed flex-1 text-sm sm:text-[15px] mb-5 sm:mb-8">{description}</p>

    <div className="w-full mt-auto pt-4 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between gap-3">
      <span className="font-bold text-slate-900 dark:text-white text-sm">{price}</span>
      <Link
        to={linkTo || '/contact'}
        className="px-3.5 py-2 min-h-[40px] rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 font-bold text-sm inline-flex items-center transition-colors"
      >
        {actionText} <ArrowRight className="w-4 h-4 ml-1.5" />
      </Link>
    </div>
  </div>
);

const ServicesPage = () => {
  const services = [
    {
      title: "Interview Preparation",
      description: "Practice with AI and expert coaches to nail your next interview.",
      icon: Users,
      colorClass: "bg-emerald-100/80 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400",
      price: "Free",
      actionText: "Book a Coach",
      linkTo: "/contact?subject=Interview+Preparation"
    },
    {
      title: "Skill Certifications",
      description: "Earn certificates to prove your skills and stand out to top employers.",
      icon: Award,
      colorClass: "bg-purple-100/80 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400",
      price: "Free",
      actionText: "Explore Courses",
      linkTo: "/contact?subject=Skill+Certifications"
    },
    {
      title: "Career Counseling",
      description: "Get personalized 1-on-1 advice from industry veterans and recruiters.",
      icon: BookOpen,
      colorClass: "bg-orange-100/80 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400",
      price: "Free",
      actionText: "Find a Mentor",
      linkTo: "/contact?subject=Career+Counseling"
    },
    {
      title: "Skill Assessments",
      description: "Take 20-question skill tests in HTML, CSS, and JS to prove your expertise.",
      icon: FileText,
      colorClass: "bg-indigo-100/80 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400",
      price: "Free",
      actionText: "Take a Test",
      linkTo: "/test"
    },
    {
      title: "GST REGISTRATION",
      description: "Professional assistance for your GST registration process quickly and effortlessly.",
      icon: FileText,
      colorClass: "bg-blue-100/80 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400",
      price: "Free",
      actionText: "Register Now",
      linkTo: "/contact?subject=GST+REGISTRATION"
    }
  ];

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-50 dark:bg-[#0f172a] pt-6 sm:pt-14 pb-16 sm:pb-24 px-4 transition-colors duration-300">
      <Seo
        title="IT Solutions, Resume Building &amp; Career Services | Shivani Technologies"
        description="Explore custom website development, mobile apps, SEO optimization, technical interview coaching, and career mentoring on Shivani Technologies."
        path="/services"
        jsonLd={[
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Services', path: '/services' },
          ]),
          buildOrganizationSchema(),
        ]}
      />
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center max-w-3xl mx-auto space-y-2.5 sm:space-y-4 mb-8 sm:mb-14">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
            Career &amp; IT Services by <span className="text-blue-600 dark:text-blue-400">Shivani Technologies</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-[17px]">
            Empowering professionals and enterprises on the Shivani Technologies job portal (shivanitech.in) with interview preparation, skill assessments, and business solutions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {services.map((service, index) => (
            <ServiceCard key={index} {...service} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ServicesPage;
