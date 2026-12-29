import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Tag } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
}

interface DarkDropdownProps {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  accent?: string;
  allowCustom?: boolean;
  customPlaceholder?: string;
  className?: string;
}

export const DarkDropdown: React.FC<DarkDropdownProps> = ({
  value,
  options,
  onChange,
  placeholder = 'Select...',
  accent = '#B8FF3B',
  allowCustom = false,
  customPlaceholder = 'Type custom tag...',
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((o) => o.value === value);
  const displayLabel = selectedOption
    ? selectedOption.label
    : value
      ? value
      : placeholder;

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleAddCustom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    onChange(trimmed);
    setCustomInput('');
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex w-full items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition cursor-pointer ${
          open
            ? 'border-white/30 bg-[#18181E] text-white'
            : 'border-white/10 bg-black/50 text-zinc-200 hover:border-white/20 hover:text-white'
        }`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-zinc-400 transition-transform duration-150 ${
            open ? 'rotate-180 text-white' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-full min-w-[210px] overflow-hidden rounded-2xl border border-white/15 bg-[#121216] p-1.5 shadow-2xl shadow-black/80 backdrop-blur-xl">
          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {options.map((opt) => {
              const active = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition cursor-pointer ${
                    active
                      ? 'bg-white/10 text-white font-semibold'
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} />}
                </button>
              );
            })}
          </div>

          {allowCustom && (
            <div className="mt-1.5 border-t border-white/10 pt-1.5">
              <div className="flex items-center gap-1.5 px-1">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.stopPropagation();
                        handleAddCustom();
                      }
                    }}
                    placeholder={customPlaceholder}
                    className="w-full rounded-lg border border-white/10 bg-black/60 py-1.5 pl-7 pr-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-white/30"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddCustom}
                  disabled={!customInput.trim()}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#08080A] transition hover:brightness-110 disabled:opacity-35 cursor-pointer"
                  style={{ backgroundColor: accent }}
                  title="Use custom tag"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
