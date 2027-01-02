import { render, screen } from '@testing-library/react';
import { de } from 'date-fns/locale/de';
import { describe, expect, it } from 'vitest';

import { AnimatedNumber } from '../AnimatedNumber';
import { Carousel } from '../Carousel';
import { DatePicker } from '../DatePicker';
import { Pagination } from '../Pagination';
import { Spinner } from '../Spinner';
import { OfficinaProvider } from './OfficinaProvider';

const pager = <Pagination page={2} totalPages={5} onPageChange={() => {}} />;

describe('OfficinaProvider', () => {
  it('leaves components in English without a provider', () => {
    render(pager);
    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
  });

  it('translates what it is given and keeps the rest', () => {
    render(
      <OfficinaProvider messages={{ pagination: { next: 'Nächste Seite' } }}>
        {pager}
      </OfficinaProvider>,
    );
    expect(screen.getByRole('button', { name: 'Nächste Seite' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeInTheDocument();
  });

  it('lets a nested provider change only what it sets', () => {
    render(
      <OfficinaProvider messages={{ pagination: { next: 'Weiter', previous: 'Zurück' } }}>
        <OfficinaProvider messages={{ pagination: { next: 'Vor' } }}>{pager}</OfficinaProvider>
      </OfficinaProvider>,
    );
    expect(screen.getByRole('button', { name: 'Vor' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Zurück' })).toBeInTheDocument();
  });

  it('keeps a prop over the provider', () => {
    render(
      <OfficinaProvider messages={{ common: { loading: 'Lädt…' } }}>
        <Spinner />
        <Spinner label="Saving" />
      </OfficinaProvider>,
    );
    expect(screen.getByRole('status', { name: 'Lädt…' })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: 'Saving' })).toBeInTheDocument();
  });

  it('takes functions for text with values in it', () => {
    render(
      <OfficinaProvider messages={{ carousel: { goTo: (slide: number) => `Folie ${slide}` } }}>
        <Carousel>
          <div>One</div>
          <div>Two</div>
        </Carousel>
      </OfficinaProvider>,
    );
    expect(screen.getByRole('button', { name: 'Folie 2' })).toBeInTheDocument();
  });

  it('sets the date locale of date components', () => {
    render(
      <OfficinaProvider dateLocale={de}>
        <DatePicker value={new Date(2026, 0, 1)} onChange={() => {}} />
      </OfficinaProvider>,
    );
    expect(screen.getByRole('button')).toHaveTextContent('1. Jan. 2026');
  });

  it('sets the number locale', () => {
    render(
      <OfficinaProvider locale="de-DE">
        <AnimatedNumber value={1234567} duration={0} />
      </OfficinaProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('1.234.567');
  });
});
