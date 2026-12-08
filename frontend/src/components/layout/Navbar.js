import Link from "next/link";

export default function Navbar() {
  return (
    <header className="w-full border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-black">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
          Hotel<span className="text-blue-600">Reserve</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-400">
          <Link href="/" className="transition hover:text-zinc-900 dark:hover:text-white">
            Home
          </Link>
          <Link href="/hotels" className="transition hover:text-zinc-900 dark:hover:text-white">
            Find Hotels
          </Link>
          <Link href="/bookings" className="transition hover:text-zinc-900 dark:hover:text-white">
            My Bookings
          </Link>
          <Link
            href="/auth/login"
            className="rounded-full bg-blue-600 px-4 py-2 text-white transition hover:bg-blue-700"
          >
            Sign In
          </Link>
        </nav>
      </div>
    </header>
  );
}

