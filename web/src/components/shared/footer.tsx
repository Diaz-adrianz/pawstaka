import { Logo } from '@/assets/images';
import authStore from '@/stores/auth.store';
import { Link } from 'react-router-dom';

function Footer() {
  const authenticated = authStore((s) => s.status) === 'authenticated';

  const links = [
    { label: 'Home', to: '/' },
    { label: 'Catalog', to: '/catalog' },
    ...(authenticated ? [] : [{ label: 'Sign in', to: '/auth/signin' }]),
  ];

  return (
    <footer className="w-full border-t bg-background">
      <div className="container mx-auto flex flex-col gap-8 px-4 py-10 md:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-8">
          <div className="max-w-xs">
            <Link to="/" className="flex items-center gap-2">
              <img src={Logo} alt="" className="w-12" />
              <span className="typo-heading-sm">Pawstaka</span>
            </Link>
            <p className="mt-3 typo-body-sm text-muted-foreground">
              Explore book collections, discover your next favorite read, and
              enjoy a delightful digital library experience.
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-col gap-2">
            <span className="typo-overline text-muted-foreground">Explore</span>
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="typo-body-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <p className="border-t pt-6 typo-caption text-muted-foreground">
          &copy; {new Date().getFullYear()} Pawstaka. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export { Footer };
