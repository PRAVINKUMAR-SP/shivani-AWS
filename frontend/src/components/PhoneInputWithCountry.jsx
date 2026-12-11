import React, { useState } from 'react';
import CountryCodeDropdown from './CountryCodeDropdown';

const PhoneInputWithCountry = ({ value = '', onChange, className = '', placeholder = 'Mobile Number' }) => {
  const [fallbackCode, setFallbackCode] = useState('+91');

  let countryCode = fallbackCode;
  let phoneNumber = '';

  if (value) {
    if (value.includes(' ')) {
      const parts = value.split(' ');
      countryCode = parts[0] || fallbackCode;
      phoneNumber = parts.slice(1).join(' ');
    } else {
      phoneNumber = value;
    }
  }

  const handlePhoneChange = (e) => {
    const val = e.target.value;
    if (/^\d{0,10}$/.test(val)) {
      onChange(`${countryCode} ${val}`);
    }
  };

  const handleCodeChange = (code) => {
    setFallbackCode(code);
    onChange(`${code} ${phoneNumber}`);
  };

  return (
    <div className={`flex bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus-within:bg-white dark:focus-within:bg-slate-800 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all shadow-sm hover:border-slate-300 dark:hover:border-slate-600 overflow-hidden ${className}`}>
      <div className="flex items-center px-3 border-r border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-700/60 shrink-0">
        <CountryCodeDropdown value={countryCode} onChange={handleCodeChange} className="text-sm bg-transparent" />
      </div>
      <input
        type="tel"
        placeholder={placeholder}
        value={phoneNumber}
        onChange={handlePhoneChange}
        className="w-full min-w-0 px-4 py-3 sm:py-3.5 bg-transparent border-none text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none text-sm sm:text-base"
      />
    </div>
  );
};

export default PhoneInputWithCountry;
