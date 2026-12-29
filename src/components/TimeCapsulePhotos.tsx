import React, { useState } from 'react';
import { Calendar, Camera, Maximize2, Trash2, Upload, X } from 'lucide-react';
import { MemberProfile, MemberTimeCapsule, TimeCapsulePhoto } from '../types';

interface TimeCapsulePhotosProps {
  member: MemberProfile;
  year: number;
  onChange: (next: MemberTimeCapsule) => void;
}

type SlotKey = 'jan1' | 'dec27';

/** Resize & compress any phone/desktop photo to <= 760px JPEG (~55-90KB) for fast cloud sync */
function compressImageToDataUrl(file: File, maxDim = 760, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const TimeCapsulePhotos: React.FC<TimeCapsulePhotosProps> = ({
  member,
  year,
  onChange,
}) => {
  const capsule = member.timeCapsule || {};
  const [busySlot, setBusySlot] = useState<SlotKey | null>(null);
  const [lightbox, setLightbox] = useState<{ label: string; photo: TimeCapsulePhoto } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const slots: Array<{
    key: SlotKey;
    badge: string;
    title: string;
    subtitle: string;
    placeholder: string;
  }> = [
    {
      key: 'jan1',
      badge: `JAN 1, ${year}`,
      title: 'Day One',
      subtitle: 'Starting point — how the year began',
      placeholder: `Where ${member.name}'s head is at on Jan 1...`,
    },
    {
      key: 'dec27',
      badge: `DEC 27, ${year}`,
      title: 'Year End',
      subtitle: '360 days later — how it ended',
      placeholder: `Final form on Dec 27, ${year}...`,
    },
  ];

  const handleUpload = async (slot: SlotKey, file?: File) => {
    if (!file) return;
    setError(null);
    setBusySlot(slot);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      const existing = capsule[slot];
      onChange({
        ...capsule,
        [slot]: {
          dataUrl,
          caption: existing?.caption || '',
          uploadedAt: new Date().toISOString(),
        },
      });
    } catch {
      setError('Could not process that image. Please try a JPG, PNG, or WebP photo.');
    } finally {
      setBusySlot(null);
    }
  };

  const handleCaptionChange = (slot: SlotKey, caption: string) => {
    const existing = capsule[slot];
    if (!existing) return;
    onChange({
      ...capsule,
      [slot]: {
        ...existing,
        caption,
      },
    });
  };

  const handleRemove = (slot: SlotKey) => {
    const next = { ...capsule };
    delete next[slot];
    onChange(next);
  };

  return (
    <section className="rounded-3xl border border-white/[0.08] bg-[#111114] p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-zinc-400">
            <Camera className="h-3.5 w-3.5" style={{ color: member.accent }} />
            {year} Photo Time Capsule
          </div>
          <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
            Jan 1 vs Dec 27
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-zinc-400">
            Drop a photo on Jan 1 and another on Dec 27 to see the full {year} transformation.
          </p>
        </div>

        {capsule.jan1 && capsule.dec27 && (
          <span
            className="rounded-full px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#08080A]"
            style={{ backgroundColor: member.accent }}
          >
            Both Captured
          </span>
        )}
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {slots.map((slot) => {
          const photo = capsule[slot.key];
          const isBusy = busySlot === slot.key;

          return (
            <div
              key={slot.key}
              className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-black/40"
            >
              {/* Slot Header */}
              <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5" style={{ color: member.accent }} />
                  <span className="font-mono text-xs font-bold tracking-wider text-white">
                    {slot.badge}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-zinc-500">{slot.title}</span>
              </div>

              {/* Photo Area */}
              {photo ? (
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#08080A] group">
                  <img
                    src={photo.dataUrl}
                    alt={`${member.name} — ${slot.badge}`}
                    className="h-full w-full object-cover"
                  />
                  {/* Quick actions overlay */}
                  <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLightbox({ label: `${member.name} · ${slot.badge}`, photo })}
                      title="View full photo"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85 cursor-pointer"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                    <label
                      title="Replace photo"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleUpload(slot.key, e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleRemove(slot.key)}
                      title="Remove photo"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/65 text-rose-300 backdrop-blur-md transition hover:bg-rose-500/80 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex aspect-[4/3] w-full cursor-pointer flex-col items-center justify-center gap-2.5 border-dashed bg-white/[0.015] p-6 text-center transition hover:bg-white/[0.04]">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/50"
                    style={{ color: member.accent }}
                  >
                    <Camera className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-zinc-200">
                      {isBusy ? 'Compressing & saving...' : `Add ${slot.badge} Photo`}
                    </div>
                    <div className="mt-0.5 text-xs text-zinc-500">{slot.subtitle}</div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isBusy}
                    className="hidden"
                    onChange={(e) => {
                      handleUpload(slot.key, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              )}

              {/* Caption input when photo exists */}
              {photo && (
                <div className="border-t border-white/[0.06] p-3">
                  <input
                    type="text"
                    value={photo.caption || ''}
                    onChange={(e) => handleCaptionChange(slot.key, e.target.value)}
                    placeholder={slot.placeholder}
                    className="w-full rounded-lg border border-white/[0.07] bg-black/50 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 outline-none focus:border-white/25"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Fullscreen Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90dvh] max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-[#0D0D10] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-200">
                {lightbox.label}
              </span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={lightbox.photo.dataUrl}
              alt={lightbox.label}
              className="max-h-[75dvh] w-auto object-contain"
            />
            {lightbox.photo.caption && (
              <div className="border-t border-white/10 px-4 py-3 text-sm text-zinc-300">
                &ldquo;{lightbox.photo.caption}&rdquo;
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
