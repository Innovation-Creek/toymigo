import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HelpBlocks } from '@/components/help-blocks';
import { Shell } from '@/components/shell';
import { helpTopic, sectionsOf } from '@/lib/help';
import { requireStaff } from '@/lib/staff';

export async function generateMetadata({ params }: PageProps<'/help/[topic]'>): Promise<Metadata> {
  return { title: helpTopic((await params).topic)?.title ?? 'Help' };
}

export default async function HelpTopicPage({ params }: PageProps<'/help/[topic]'>) {
  const { user, roles } = await requireStaff();
  const topic = helpTopic((await params).topic);
  if (!topic) notFound();
  const sections = sectionsOf(topic);
  return (
    <Shell roles={roles} email={user.email}>
      <div className="flex flex-col gap-1">
        <Link href="/help" className="text-sm font-semibold text-brand-blue">← Help and support</Link>
        <h1 className="text-2xl font-bold">{topic.title}</h1>
        <p className="text-sm text-ink-subtle">{topic.summary} For: {topic.who}.</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[280px_minmax(0,1fr)]">
        <nav aria-label="On this page" className="card h-fit xl:sticky xl:top-6">
          <h2 className="mb-2 font-bold">On this page</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-brand-blue underline">{s.title}</a></li>)}
          </ul>
        </nav>
        <div className="flex max-w-3xl flex-col gap-4">
          {sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`} className="card flex scroll-mt-6 flex-col gap-3">
              <h2 id={`${s.id}-title`} className="text-lg font-bold">{s.title}</h2>
              <HelpBlocks blocks={s.blocks} />
            </section>
          ))}
        </div>
      </div>
    </Shell>
  );
}
