import { LoginForm } from './login-form';

export const metadata = { title: 'Log in' };

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const next = (await searchParams).next;
  // Only same-site paths, never an open redirect.
  const safeNext = typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 pt-6">
      <h1 className="text-center text-3xl font-semibold text-brand-blue">Welcome to <span className="text-brand-orange">ToyMigo</span></h1>
      <LoginForm next={safeNext} />
    </div>
  );
}
