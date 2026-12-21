import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Prose } from './Prose';

describe('Prose', () => {
  it('names the column of each cell when tables stack on a phone', () => {
    const source = '| «Field» | Job |\n| --- | --- |\n| name | Names it |';
    const { container, rerender } = render(<Prose source={source} stackTables />);
    expect(container.querySelector('.stack-table')).not.toBeNull();
    expect(screen.getByText('name').closest('td')).toHaveAttribute('data-label', 'Field');
    rerender(<Prose source={source} />);
    expect(container.querySelector('.stack-table')).toBeNull();
  });

  it('renders every block kind with inline code and bold', () => {
    render(
      <Prose
        source={`
          ## Keys and «partitions»

          Use **trip_id** as the key.

          - one
          - two

          ~~~sql
          SELECT 1;
          ~~~

          | Setting | Effect |
          |---|---|
          | acks=all | Durable |

          > [!senior] Say why
          > Tie the key to ordering.
        `}
      />,
    );
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Keys and partitions');
    expect(screen.getByText('trip_id').tagName).toBe('STRONG');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    // The code block colours its tokens, so the text spans several elements.
    expect(screen.getByText('SELECT')).toHaveClass('text-code-keyword');
    expect(screen.getByText('SELECT').closest('code')).toHaveTextContent('SELECT 1;');
    expect(screen.getByText('SQL')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Setting' })).toBeInTheDocument();
    expect(screen.getByText(/Tie the key to ordering/)).toBeInTheDocument();
  });

  it('leaves out the language label for plain text diagrams', () => {
    render(<Prose source={'~~~text\na -> b\n~~~'} />);
    expect(screen.queryByText('TEXT')).not.toBeInTheDocument();
  });
});
