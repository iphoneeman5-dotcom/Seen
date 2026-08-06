import Link from "next/link";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "#how-it-works", label: "How it works" },
      { href: "#features", label: "Features" },
      { href: "#pricing", label: "Pricing" },
      { href: "/extension", label: "Chrome extension" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/signup", label: "Sign up" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

export function LandingFooter() {
  return (
    <footer className="border-t border-border px-6 py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 sm:flex-row sm:justify-between">
        <div className="max-w-xs">
          <Link href="/" className="font-display text-2xl italic">
            Seen
          </Link>
          <p className="mt-3 text-sm text-muted-foreground">
            Your personal fashion memory. One closet, every device.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-8 sm:gap-16">
          {COLUMNS.map((col) => (
            <div key={col.title}>
              <p className="mb-3 text-xs font-medium tracking-widest text-muted-foreground uppercase">
                {col.title}
              </p>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-12 max-w-6xl border-t border-border pt-6 text-xs text-muted-foreground">
        © {new Date().getFullYear()} Seen. All rights reserved.
      </div>
    </footer>
  );
}
