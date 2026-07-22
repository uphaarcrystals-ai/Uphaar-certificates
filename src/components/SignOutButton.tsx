import { logout } from '@/app/login/actions'

export function SignOutButton() {
  return (
    <form action={logout}>
      <button className="rounded-md border border-line px-3 py-1.5 text-xs text-ink/70 transition hover:bg-paper">
        Sign out
      </button>
    </form>
  )
}
