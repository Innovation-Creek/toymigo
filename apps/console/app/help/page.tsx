import Link from 'next/link';
import { Shell } from '@/components/shell';
import { COMMON_QUESTIONS, HELP_TOPICS } from '@/lib/help';
import { requireStaff } from '@/lib/staff';

export const metadata = { title: 'Help' };

export default async function Help() {
  const { user, roles } = await requireStaff();
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Help and support</h1>
      <section className="card flex flex-col gap-2" aria-labelledby="common">
        <h2 id="common" className="font-bold">Common questions</h2>
        <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {COMMON_QUESTIONS.map((q) => <li key={q.href}><Link href={q.href} className="text-brand-blue underline">{q.question}</Link></li>)}
        </ul>
      </section>
      <section className="flex flex-col gap-3" aria-labelledby="topics">
        <h2 id="topics" className="font-bold">All topics</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {HELP_TOPICS.map((t) => (
            <li key={t.slug} className="card flex flex-col gap-1">
              <h3><Link href={`/help/${t.slug}`} className="font-bold text-brand-blue underline">{t.title}</Link></h3>
              <p className="text-sm">{t.summary}</p>
              <p className="mt-auto pt-2 text-xs text-ink-subtle">For: {t.who}</p>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
