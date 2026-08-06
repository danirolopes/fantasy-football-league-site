import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { T, t } from 'gt-react';
import { ArrowRight, MessageCircle, RefreshCw } from 'lucide-react';
import {
  MockFrame,
  OwnerCareerMock,
  RivalryMock,
  StandingsMock,
} from '@/components/landing/landing-mocks';
import { ProductHeader } from '@/components/product-header';
import { buildOgImagePath, getDefaultDescription, usePageMeta } from '@/lib/page-meta';
import { cn } from '@/lib/utils';
import { useInView } from '@/lib/use-in-view';

const WHATSAPP_NUMBER = '5512997482909';

function useWhatsAppHref(): string {
  const message = t('Hi! I want Fantasy HoF for my league.');
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={cn('landing-reveal', inView && 'is-visible', className)}
      style={delay > 0 ? { animationDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

function WhatsAppCta({ children, className }: { children: ReactNode; className?: string }) {
  const href = useWhatsAppHref();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="cta-whatsapp"
      className={cn(
        'inline-flex w-fit items-center gap-3 border border-primary bg-primary px-5 py-3 font-display text-xs tracking-[0.25em] text-primary-foreground uppercase transition-[scale,colors] duration-150 hover-elevate active:scale-[0.96]',
        className
      )}
    >
      <MessageCircle className="size-4" strokeWidth={2} aria-hidden />
      {children}
    </a>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 60% 50% at 80% 20%, hsl(var(--brand) / 0.22) 0%, transparent 55%), linear-gradient(165deg, hsl(var(--background)) 0%, hsl(var(--card)) 55%, hsl(var(--brand) / 0.12) 100%)',
        }}
      />
      <div className="relative mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-10 md:px-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:pb-28 lg:pt-16">
        <div>
          <Reveal>
            <p className="font-display text-xs tracking-[0.3em] text-brand uppercase">
              Fantasy HoF
            </p>
          </Reveal>
          <Reveal delay={100}>
            <h1 className="mt-4 font-display-heavy text-[clamp(2.75rem,7vw,4.75rem)] leading-[0.95] tracking-tight uppercase">
              <T>Every season. Every rivalry. One Hall of Fame.</T>
            </h1>
          </Reveal>
          <Reveal delay={200}>
            <p className="mt-6 max-w-md font-serif text-xl italic text-foreground/70">
              <T>
                Your fantasy league’s entire history — standings, careers, drafts and grudges —
                archived beautifully and kept up to date.
              </T>
            </p>
          </Reveal>
          <Reveal delay={300} className="mt-10 flex flex-wrap items-center gap-5">
            <WhatsAppCta>
              <T>Get it for your league</T>
            </WhatsAppCta>
            <Link
              to="/league/$leagueSlug"
              params={{ leagueSlug: 'wyml' }}
              className="group inline-flex items-center gap-2 font-display text-xs tracking-[0.25em] text-brand uppercase"
            >
              <T>See a live archive</T>
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={2}
                aria-hidden
              />
            </Link>
            <Link
              to="/leagues"
              data-testid="link-public-leagues"
              className="group inline-flex items-center gap-2 font-display text-xs tracking-[0.25em] text-muted-foreground uppercase hover:text-brand"
            >
              <T>Browse public Leagues</T>
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                strokeWidth={2}
                aria-hidden
              />
            </Link>
          </Reveal>
        </div>
        <Reveal delay={250} className="lg:pl-4">
          <MockFrame />
        </Reveal>
      </div>
    </section>
  );
}

function FeatureCard({
  title,
  description,
  children,
  delay,
}: {
  title: ReactNode;
  description: ReactNode;
  children: ReactNode;
  delay: number;
}) {
  return (
    <Reveal delay={delay}>
      <article className="flex h-full flex-col border border-foreground/15 bg-card transition-colors hover:border-brand">
        <div className="border-b border-foreground/10 bg-background">{children}</div>
        <div className="p-5">
          <h3 className="font-display text-lg tracking-wide uppercase">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
        </div>
      </article>
    </Reveal>
  );
}

function Features() {
  return (
    <section className="border-t border-foreground/10 px-6 py-20 md:px-10">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <h2 className="font-display text-3xl tracking-wide uppercase">
            <T>What your league gets</T>
          </h2>
          <p className="mt-2 font-serif text-lg italic text-muted-foreground">
            <T>The archive your group chat deserves.</T>
          </p>
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FeatureCard
            delay={0}
            title={<T>Every season, preserved</T>}
            description={
              <T>
                Standings, playoffs, drafts and matchups for every year of your league — imported
                from NFL Fantasy and Sleeper.
              </T>
            }
          >
            <div className="aspect-[4/3] lg:aspect-[11/10] overflow-hidden">
              <StandingsMock animated={false} />
            </div>
          </FeatureCard>
          <FeatureCard
            delay={100}
            title={<T>Careers, not just seasons</T>}
            description={
              <T>
                Owners build all-time records, trophies and placements across every season they
                play.
              </T>
            }
          >
            <div className="aspect-[4/3] lg:aspect-[11/10] overflow-hidden">
              <OwnerCareerMock animated={false} />
            </div>
          </FeatureCard>
          <FeatureCard
            delay={200}
            title={<T>Rivalries, quantified</T>}
            description={
              <T>
                Head-to-head matrices, luck analysis and blowouts — the numbers behind every grudge.
              </T>
            }
          >
            <div className="aspect-[4/3] lg:aspect-[11/10] overflow-hidden">
              <RivalryMock animated={false} />
            </div>
          </FeatureCard>
          <FeatureCard
            delay={300}
            title={<T>Always up to date</T>}
            description={
              <T>Weekly sync with Sleeper keeps the current season fresh. No manual entry, ever.</T>
            }
          >
            <div className="flex aspect-[4/3] lg:aspect-[11/10] overflow-hidden items-center justify-center p-4">
              <span className="flex size-16 items-center justify-center rounded-full border border-brand/40 bg-brand/10">
                <RefreshCw className="size-7 text-brand" strokeWidth={1.5} aria-hidden />
              </span>
            </div>
          </FeatureCard>
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  {
    title: <T>Message us on WhatsApp</T>,
    description: (
      <T>Tell us about your league — platform, years of history and how many members play.</T>
    ),
  },
  {
    title: <T>We set everything up</T>,
    description: (
      <T>
        We provision your League and import every season we can find, from NFL Fantasy to Sleeper.
      </T>
    ),
  },
  {
    title: <T>Share the link</T>,
    description: (
      <T>
        Invite your members. They claim their Owners, comment on matchups and relive every season.
      </T>
    ),
  },
];

function HowItWorks() {
  return (
    <section className="border-t border-foreground/10 bg-card px-6 py-20 md:px-10">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <h2 className="font-display text-3xl tracking-wide uppercase">
            <T>How it works</T>
          </h2>
        </Reveal>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal key={index} delay={index * 120}>
              <li className="flex gap-4">
                <span
                  aria-hidden
                  className="font-display-heavy text-4xl leading-none text-brand/70 tabular-nums"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg tracking-wide uppercase">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function LiveDemo() {
  return (
    <section className="border-t border-foreground/10 px-6 py-20 md:px-10">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <Link
            to="/league/$leagueSlug"
            params={{ leagueSlug: 'wyml' }}
            className="group flex flex-wrap items-center justify-between gap-6 border border-foreground/15 px-6 py-8 transition-colors hover:border-brand md:px-10"
          >
            <div>
              <p className="font-display text-xs tracking-[0.3em] text-brand uppercase">
                <T>Live demo</T>
              </p>
              <p className="mt-3 font-display text-2xl uppercase md:text-3xl">
                Watch Your Mouth League
              </p>
              <p className="mt-2 font-serif italic text-muted-foreground">
                <T>Ten seasons of real history, archived. Take a look around.</T>
              </p>
            </div>
            <ArrowRight
              className="size-8 text-brand transition-transform duration-200 group-hover:translate-x-1"
              strokeWidth={1.5}
              aria-hidden
            />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative overflow-hidden border-t border-foreground/10 px-6 py-24 md:px-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 55% 60% at 50% 100%, hsl(var(--brand) / 0.18) 0%, transparent 60%)',
        }}
      />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
        <Reveal>
          <h2 className="font-display-heavy text-[clamp(2.25rem,6vw,3.75rem)] leading-[0.95] tracking-tight uppercase">
            <T>Ready to immortalize your league?</T>
          </h2>
        </Reveal>
        <Reveal delay={120}>
          <p className="mt-5 max-w-md font-serif text-lg italic text-foreground/70">
            <T>Message us on WhatsApp — we set everything up for you.</T>
          </p>
        </Reveal>
        <Reveal delay={240} className="mt-9">
          <WhatsAppCta>
            <T>Get it for your league</T>
          </WhatsAppCta>
        </Reveal>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-foreground/10 px-6 py-8 md:px-10">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
        <p className="font-serif text-sm italic text-muted-foreground">
          Fantasy HoF — <T>Hall of Fame do seu Fantasy</T>
        </p>
        <nav className="flex items-center gap-5">
          <Link
            to="/leagues"
            className="font-display text-xs tracking-[0.2em] text-muted-foreground uppercase hover:text-brand"
          >
            <T>Public leagues</T>
          </Link>
          <Link
            to="/login"
            search={{ redirect: '/' }}
            className="font-display text-xs tracking-[0.2em] text-muted-foreground uppercase hover:text-brand"
          >
            <T>Sign in</T>
          </Link>
        </nav>
      </div>
    </footer>
  );
}

export function LandingPage() {
  usePageMeta({
    description: getDefaultDescription(),
    image: buildOgImagePath('Fantasy HoF'),
    path: '/',
  });

  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="landing-page">
      <ProductHeader signInRedirect="/" />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <LiveDemo />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
