import { eq } from 'drizzle-orm';
import PageHeader from '@/components/admin/PageHeader';
import { getDb } from '@/db/client';
import {
  profile as profileTable,
  profileTranslations as profileTranslationsTable,
} from '@/db/schema';
import { requireUser } from '@/lib/session';
import { parseSocialAccounts } from '@/lib/social';
import ProfileForm from './ProfileForm';

export default async function AdminProfilePage() {
  await requireUser();
  const db = getDb();
  const [[row], [enRow]] = await Promise.all([
    db.select().from(profileTable).where(eq(profileTable.id, 1)).limit(1),
    db
      .select()
      .from(profileTranslationsTable)
      .where(eq(profileTranslationsTable.locale, 'en'))
      .limit(1),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil & Kredensial Dokter"
        description="Perbarui biodata, riwayat pendidikan, pengalaman klinis, foto profil, media sosial, dan tautan booking global."
      />

      <ProfileForm
        initialProfile={{
          fullName: row?.fullName ?? '',
          specialty: row?.specialty ?? '',
          subSpecialty: row?.subSpecialty ?? '',
          strSipDisplay: row?.strSipDisplay ?? '',
          education: row?.education ?? '',
          certifications: row?.certifications ?? '',
          experienceHistory: row?.experienceHistory ?? '',
          organizations: row?.organizations ?? '',
          bookingUrl: row?.bookingUrl ?? '',
          email: row?.email ?? '',
          socialAccounts: parseSocialAccounts(row?.socialLinks),
          personalStory: row?.personalStory ?? '',
          heroTagline: row?.heroTagline ?? '',
          heroBookingLabel: row?.heroBookingLabel ?? '',
          heroWhatsappLabel: row?.heroWhatsappLabel ?? '',
          photoImageId: row?.photoImageId ?? null,
          en: {
            specialty: enRow?.specialty ?? '',
            subSpecialty: enRow?.subSpecialty ?? '',
            education: enRow?.education ?? '',
            certifications: enRow?.certifications ?? '',
            experienceHistory: enRow?.experienceHistory ?? '',
            organizations: enRow?.organizations ?? '',
            personalStory: enRow?.personalStory ?? '',
            heroTagline: enRow?.heroTagline ?? '',
            heroBookingLabel: enRow?.heroBookingLabel ?? '',
            heroWhatsappLabel: enRow?.heroWhatsappLabel ?? '',
          },
        }}
      />
    </div>
  );
}
