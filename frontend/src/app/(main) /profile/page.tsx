'use client';

import { useAuth } from '@/hooks/useAuth';
import { ProfileHeader } from '@/components/profile/ProfileHeader';
import { ProfileInfo } from '@/components/profile/ProfileInfo';
import { ProfileSettings } from '@/components/profile/ProfileSettings';

export default function ProfilePage() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <ProfileHeader user={user} />
        <ProfileInfo user={user} />
        <ProfileSettings user={user} />
      </div>
    </div>
  );
}