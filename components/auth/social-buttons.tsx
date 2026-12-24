export function SocialButtons({ next }: { next?: string | null }) {
  const qs = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="mt-5">
      <div className="relative my-4 flex items-center">
        <div className="flex-grow border-t border-line" />
        <span className="mx-3 shrink-0 text-xs font-medium uppercase text-ink/50">or continue with</span>
        <div className="flex-grow border-t border-line" />
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <a
          href={`/api/auth/google${qs}`}
          className="btn border border-line bg-white text-ink hover:bg-surface"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z" />
            <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z" />
            <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.1 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c.9-2.9 3.6-4.9 6.8-4.9z" />
          </svg>
          Google
        </a>
        <a
          href={`/api/auth/facebook${qs}`}
          className="btn bg-[#1877F2] text-white hover:bg-[#166FE5]"
        >
          <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.96h-1.51c-1.49 0-1.95.93-1.95 1.88v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.08 24 18.09 24 12.07z" />
          </svg>
          Facebook
        </a>
      </div>
    </div>
  );
}
