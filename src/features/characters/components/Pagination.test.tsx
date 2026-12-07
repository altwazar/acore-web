import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { format } from '../../../shared/i18n';
import { Pagination } from './Pagination';

const labels = {
  prev: 'Previous',
  next: 'Next',
  page: 'Page {page} of {pages}',
  total: '{total} found',
};

function renderPagination(page: number, pages: number, onPage = vi.fn()) {
  render(
    <Pagination page={page} pages={pages} total={51} labels={labels} format={format} onPage={onPage} />,
  );
  return onPage;
}

describe('Pagination', () => {
  it('shows the current page and total', () => {
    renderPagination(2, 3);
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument();
    expect(screen.getByText('51 found')).toBeInTheDocument();
  });

  it('disables Previous on the first page', () => {
    renderPagination(1, 3);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled();
  });

  it('disables Next on the last page', () => {
    renderPagination(3, 3);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('steps one page per click', () => {
    const onPage = renderPagination(2, 3);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPage).toHaveBeenLastCalledWith(3);
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(onPage).toHaveBeenLastCalledWith(1);
  });

  it('collapses to a single page when the result fits', () => {
    renderPagination(1, 1);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });
});
