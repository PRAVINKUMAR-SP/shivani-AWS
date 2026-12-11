import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

const CustomDropdown = ({
  options,
  value,
  onChange,
  colorMap = {},
  defaultColorClass = 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200',
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentColorClass = colorMap[value] || defaultColorClass;
  const textColorClass = currentColorClass.match(/text-[a-z]+-[0-9]+/)?.[0] || 'text-slate-500';
  const selectedOption = options.find(o => o.value === value) || { label: value, value };

  return (
    <div className={`relative inline-block text-left w-full min-w-[120px] ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between px-4 py-2.5 min-h-[42px] text-sm font-semibold rounded-xl border shadow-sm transition-[border-color,box-shadow,background-color] duration-150 outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500/50 hover:shadow ${currentColorClass}`}
      >
        <span className="truncate">{selectedOption.label}</span>
        <ChevronDown className={`w-4 h-4 ml-2 flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''} ${textColorClass}`} />
      </button>

      {isOpen && (
        <div className="animate-page-enter absolute right-0 sm:left-0 sm:right-auto z-50 mt-1.5 w-full min-w-[180px] max-w-[calc(100vw-2rem)] max-h-60 overflow-y-auto overscroll-contain rounded-xl bg-white dark:bg-slate-800 shadow-xl border border-slate-100 dark:border-slate-700 ring-1 ring-black/5 focus:outline-none">
          <div className="py-1">
            {options.map((opt) => {
              const optColorClass = colorMap[opt.value] || 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400';
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={`block w-full text-left px-4 py-2.5 text-sm font-semibold transition-colors ${
                    value === opt.value
                      ? optColorClass
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-blue-600 dark:hover:text-blue-400'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomDropdown;
