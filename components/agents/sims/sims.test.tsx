import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Simulator } from './Simulator';

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

describe('the simulators of the ADK course', () => {
  it('steps through a turn that fails well', () => {
    render(<Simulator id="loop" />);
    press('Down');
    for (let i = 0; i < 6; i += 1) press('Next event');
    expect(screen.getByText('Failed well')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next event' })).toBeDisabled();
    press('Start again');
    expect(screen.getByText('Ready')).toBeInTheDocument();
  });

  it('routes a message to its desk', () => {
    render(<Simulator id="router" />);
    press('Table for 4 on Friday?');
    expect(screen.getByText('has the guest')).toBeInTheDocument();
    expect(screen.getByText(/Score: 1 of 1/)).toBeInTheDocument();
    press('Vague');
    expect(screen.queryByText('has the guest')).not.toBeInTheDocument();
  });

  it('hides a session key from another guest', () => {
    render(<Simulator id="scopes" />);
    press('Write party_size');
    expect(screen.getByText('"4"')).toBeInTheDocument();
    press('Sam, new session');
    expect(screen.getByText('Not visible here')).toBeInTheDocument();
  });

  it('pays £40 only when the rule and the guard are both off', () => {
    render(<Simulator id="refund" />);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '40' } });
    const [rule, guard] = screen.getAllByRole('button', { name: 'Off' });
    if (rule === undefined || guard === undefined) throw new Error('no switches');
    fireEvent.click(rule);
    expect(screen.getByText('Blocked')).toBeInTheDocument();
    fireEvent.click(guard);
    expect(screen.getByText('£40 refunded')).toBeInTheDocument();
  });

  it('drops only the poisoned review', () => {
    render(<Simulator id="shield" />);
    expect(screen.getByText('Exposed')).toBeInTheDocument();
    press('Drop bad items');
    expect(screen.getAllByText('Reaches the model')).toHaveLength(3);
    expect(screen.getByText('Shielded')).toBeInTheDocument();
  });

  it('runs a turn with retries', () => {
    render(<Simulator id="retry" />);
    fireEvent.change(screen.getByLabelText('Chance of a 429'), { target: { value: '0' } });
    press('Run a turn');
    expect(screen.getByText('200 OK')).toBeInTheDocument();
    expect(screen.getByText('Success')).toBeInTheDocument();
  });

  it('fails an extra call under an exact match', () => {
    render(<Simulator id="trajectory" />);
    press('Add preload_memory');
    expect(screen.getByText('Pass')).toBeInTheDocument();
    press('EXACT');
    expect(screen.getByText('Fail')).toBeInTheDocument();
  });
});
