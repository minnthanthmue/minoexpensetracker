import React, { useEffect, useRef, useState } from 'react';
import type { UserProfile } from '../types/mino';
import {
  MinoCameraIcon,
  MinoCheckIcon,
  MinoCloseIcon,
  MinoEditIcon,
  MinoUserIcon,
} from './MinoIcons';

interface UserProfileSectionProps {
  profile: UserProfile;
  onUpdateProfile: (next: UserProfile) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function compressAvatarFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Invalid file'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image'));
    image.src = dataUrl;
  });

  const size = 200;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  const minSide = Math.min(img.width, img.height);
  const sx = (img.width - minSide) / 2;
  const sy = (img.height - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export const UserProfileSection: React.FC<UserProfileSectionProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [name, setName] = useState(profile.name);
  const [isEditingName, setIsEditingName] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(profile.name);
  }, [profile.name]);

  const initials = getInitials(profile.name);
  const displayName = profile.name.trim();

  const handleSaveName = (e?: React.FormEvent) => {
    e?.preventDefault();
    onUpdateProfile({
      ...profile,
      name: name.trim().slice(0, 40),
    });
    setIsEditingName(false);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Choose an image file.');
      return;
    }
    try {
      setPhotoError(null);
      const compressed = await compressAvatarFile(file);
      onUpdateProfile({
        ...profile,
        avatarUrl: compressed,
      });
    } catch {
      setPhotoError('Could not load photo.');
    }
  };

  const handleRemovePhoto = () => {
    setPhotoError(null);
    const { avatarUrl: _removed, ...rest } = profile;
    onUpdateProfile(rest);
  };

  return (
    <section
      aria-label="Profile"
      className="glass-surface rounded-[26px] px-5 py-6 flex flex-col items-center text-center"
    >
      <div className="relative">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Change profile photo"
          className="btn-tactile w-20 h-20 rounded-full bg-[#EEE9FA] border border-[#C9B9E8]/75 text-[#4F3E7A] overflow-hidden flex items-center justify-center"
        >
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={displayName || 'Profile photo'}
              className="w-full h-full object-cover"
            />
          ) : initials ? (
            <span className="text-xl font-semibold tracking-tight">{initials}</span>
          ) : (
            <MinoUserIcon className="w-8 h-8" strokeWidth={1.75} />
          )}
        </button>

        {profile.avatarUrl && (
          <button
            type="button"
            onClick={handleRemovePhoto}
            aria-label="Remove photo"
            className="btn-tactile absolute -top-0.5 -right-0.5 w-6 h-6 rounded-full bg-white border border-[#29252B]/[0.1] shadow-sm text-[#6D6771] hover:text-[#9B3B5E] flex items-center justify-center"
          >
            <MinoCloseIcon className="w-3 h-3" strokeWidth={2} />
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Upload photo"
          className="btn-tactile absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white border border-[#29252B]/[0.1] shadow-sm text-[#4F3E7A] flex items-center justify-center hover:bg-[#EEE9FA]"
        >
          <MinoCameraIcon className="w-3.5 h-3.5" strokeWidth={1.85} />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoChange}
          className="hidden"
        />
      </div>

      {photoError && (
        <p className="mt-2 text-xs text-[#9B3B5E]" role="alert">
          {photoError}
        </p>
      )}

      <div className="mt-3 w-full max-w-[240px]">
        {isEditingName ? (
          <form onSubmit={handleSaveName} className="flex items-center gap-1.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setName(profile.name);
                  setIsEditingName(false);
                }
              }}
              placeholder="Your name"
              maxLength={40}
              autoFocus
              aria-label="Profile name"
              className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl bg-white/90 border border-[#C9B9E8] text-sm font-medium text-center text-[#29252B] placeholder:text-[#89838D] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Save name"
              className="btn-tactile min-h-[38px] min-w-[38px] rounded-xl bg-[#EEE9FA] border border-[#C9B9E8]/80 text-[#3F3163] flex items-center justify-center shrink-0"
            >
              <MinoCheckIcon className="w-4 h-4" strokeWidth={2} />
            </button>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => {
              setName(profile.name);
              setIsEditingName(true);
            }}
            className="btn-tactile min-h-[36px] px-3 rounded-xl inline-flex items-center justify-center gap-1.5 hover:bg-white/60"
          >
            <span
              className={`text-[17px] font-semibold tracking-tight truncate ${
                displayName ? 'text-[#29252B]' : 'text-[#89838D]'
              }`}
            >
              {displayName || 'Your name'}
            </span>
            <MinoEditIcon className="w-3.5 h-3.5 text-[#89838D] shrink-0" strokeWidth={1.75} />
          </button>
        )}
      </div>
    </section>
  );
};
