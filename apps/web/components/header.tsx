import Link from 'next/link';
import { CartCount } from './cart-count';
import { CartIcon, SearchIcon, UserIcon } from './icons';

export function Header({ announcement }: { announcement: { message: string; link_url: string | null } | null }) {
  return (
    <header>
      {announcement && (
        <p className="bg-brand-blue px-4 py-2 text-center text-sm text-white">
          {announcement.link_url ? <Link className="underline underline-offset-2" href={announcement.link_url}>{announcement.message}</Link> : announcement.message}
        </p>
      )}
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="flex items-center gap-2" aria-label="ToyMigo home">
          <img src="/logo.png" alt="" width={44} height={44} className="rounded-xl bg-white shadow-sm" />
          <span className="font-display text-2xl font-bold"><span className="text-brand-blue">Toy</span><span className="text-brand-orange">Migo</span></span>
        </Link>
        <form action="/search" className="hidden flex-1 md:block md:max-w-md">
          <label className="flex h-12 items-center gap-2 rounded-full bg-surface px-4 text-ink-subtle shadow-sm">
            <SearchIcon />
            <span className="sr-only">Search ride-ons</span>
            <input name="q" type="search" placeholder="Search ride-ons…" className="w-full bg-transparent text-ink outline-none placeholder:text-ink-subtle" />
          </label>
        </form>
        <nav aria-label="Main" className="flex items-center gap-2">
          <Link href="/search" aria-label="Search" className="grid h-11 w-11 place-items-center rounded-full bg-surface shadow-sm md:hidden"><SearchIcon /></Link>
          <Link href="/account" aria-label="Your account" className="grid h-11 w-11 place-items-center rounded-full bg-surface shadow-sm"><UserIcon /></Link>
          <Link href="/cart" aria-label="Cart" className="relative grid h-11 w-11 place-items-center rounded-full bg-surface shadow-sm"><CartIcon /><CartCount /></Link>
        </nav>
      </div>
    </header>
  );
}
