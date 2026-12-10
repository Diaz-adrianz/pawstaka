import { ImgPlaceholder } from '@/assets/images';
import { Page, PageSection } from '@/components/shared/page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ShineBorder } from '@/components/ui/shine-border';
import { Skeleton } from '@/components/ui/skeleton';
import { TypingAnimation } from '@/components/ui/typing-animation';
import {
  useLatestBooks,
  usePopularBooks,
  usePopularCategories,
  type Book,
} from '@/features/library';
import { useSeo } from '@/lib/seo/use-seo';
import authStore from '@/stores/auth.store';
import { Link } from 'react-router-dom';

const BOOK_GRID = 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5';

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-8 text-center">
      <h2 className="typo-heading-lg">{title}</h2>
      <p className="typo-body-md text-muted-foreground">{description}</p>
    </div>
  );
}

function SectionMessage({ children }: { children: string }) {
  return <p className="py-8 text-center text-muted-foreground">{children}</p>;
}

function BookTile({ book }: { book: Book & { loanCount?: number } }) {
  return (
    <Card className="pt-0" size="sm">
      <div className="aspect-3/4 w-full">
        <img
          src={book.coverUrl ?? ImgPlaceholder}
          alt={'Cover of ' + book.title}
          className="size-full object-cover"
        />
      </div>
      <CardHeader>
        <CardTitle className="line-clamp-2">{book.title}</CardTitle>
        <CardDescription className="line-clamp-1">
          {book.author}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex h-full flex-wrap items-end gap-2">
        {book.loanCount !== undefined && (
          <Badge variant="default">
            {book.loanCount} {book.loanCount === 1 ? 'borrower' : 'borrowers'}
          </Badge>
        )}
      </CardContent>
    </Card>
  );
}

function BookSection({
  title,
  description,
  books,
  isLoading,
  isError,
  emptyText,
}: {
  title: string;
  description: string;
  books?: (Book & { loanCount?: number })[];
  isLoading: boolean;
  isError: boolean;
  emptyText: string;
}) {
  return (
    <PageSection className="py-24">
      <SectionHeading title={title} description={description} />
      {isLoading ? (
        <div className={BOOK_GRID}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="aspect-3/5 w-full" />
          ))}
        </div>
      ) : isError ? (
        <SectionMessage>Could not load books. Please try again.</SectionMessage>
      ) : books && books.length > 0 ? (
        <div className={BOOK_GRID}>
          {books.map((book) => (
            <BookTile key={book.id} book={book} />
          ))}
        </div>
      ) : (
        <SectionMessage>{emptyText}</SectionMessage>
      )}
    </PageSection>
  );
}

const HomePage = () => {
  useSeo('home');
  const authenticated = authStore((s) => s.status) === 'authenticated';

  const popularBooks = usePopularBooks(),
    latestBooks = useLatestBooks(),
    popularCategories = usePopularCategories();

  return (
    <Page className="min-h-svh">
      {/* Hero */}
      <PageSection className="items-center py-24 text-center">
        <h1 className="typo-display">
          Discover New Stories <br /> Through{' '}
          <TypingAnimation
            className="text-primary"
            words={[
              'Favorite Books',
              'Magical Worlds',
              'New Adventures',
              'Endless Knowledge',
              'Imagination',
            ]}
            loop
          />
        </h1>
        <p className="mb-8 max-w-sm typo-body-md text-muted-foreground">
          Explore book collections, discover your next favorite read, and enjoy
          a delightful digital library experience.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" asChild>
            <Link to="/catalog">Browse catalog</Link>
          </Button>
          {authenticated && (
            <Button size="lg" variant="outline" asChild>
              <Link to="/loans">My loans</Link>
            </Button>
          )}
        </div>
      </PageSection>

      {/* Popular books */}
      <BookSection
        title="Popular books"
        description="The books our readers borrow the most."
        books={popularBooks.data}
        isLoading={popularBooks.isLoading}
        isError={popularBooks.isError}
        emptyText="No popular books yet. Be the first to borrow one!"
      />

      {/* New arrivals */}
      <BookSection
        title="New arrivals"
        description="The latest books, ready to be borrowed."
        books={latestBooks.data}
        isLoading={latestBooks.isLoading}
        isError={latestBooks.isError}
        emptyText="No new books available right now."
      />

      {/* Popular categories */}
      <PageSection className="py-24">
        <SectionHeading
          title="Popular categories"
          description="Find your next read by what readers love to borrow."
        />
        {popularCategories.isLoading ? (
          <div className={BOOK_GRID}>
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : popularCategories.isError ? (
          <SectionMessage>
            Could not load categories. Please try again.
          </SectionMessage>
        ) : popularCategories.data && popularCategories.data.length > 0 ? (
          <div className={BOOK_GRID}>
            {popularCategories.data.map((category) => (
              <Card key={category.id} size="sm">
                <CardHeader>
                  <CardTitle className="line-clamp-2">
                    {category.name}
                  </CardTitle>
                  <CardDescription>
                    {category.bookCount}{' '}
                    {category.bookCount === 1 ? 'book' : 'books'}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : (
          <SectionMessage>No popular categories yet.</SectionMessage>
        )}
      </PageSection>

      {/* CTA */}
      <PageSection className="gap-2 py-16 text-center">
        <Card className="relative overflow-hidden py-16">
          <ShineBorder
            shineColor={[
              'oklch(0.71 0.1 111.99)',
              'oklch(0.82 0.12 120)',
              'oklch(0.88 0.1 100)',
            ]}
            borderWidth={12}
          />
          <CardContent className="flex-col items-center">
            <h2 className="mb-1 typo-heading-lg">
              Ready to find your next read?
            </h2>
            <p className="mb-4 typo-body-md text-muted-foreground">
              Browse the full collection and borrow your favorite books.
            </p>
            <Button size="lg" asChild>
              <Link to="/catalog">Browse catalog</Link>
            </Button>
          </CardContent>
        </Card>
      </PageSection>
    </Page>
  );
};

export default HomePage;
