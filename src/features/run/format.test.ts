import { describe, expect, it } from 'vitest';
import { formatClock, fraction } from './format';

describe('formatClock', () => {
  it('formats minutes and seconds', () => {
    expect(formatClock(180)).toBe('3:00');
    expect(formatClock(125)).toBe('2:05');
    expect(formatClock(59)).toBe('0:59');
  });

  it('rounds up so the clock reads 0:01 until it really hits zero', () => {
    expect(formatClock(0.2)).toBe('0:01');
    expect(formatClock(0)).toBe('0:00');
  });

  it('never goes negative', () => {
    expect(formatClock(-5)).toBe('0:00');
  });
});

describe('fraction', () => {
  it('clamps to 0..1', () => {
    expect(fraction(5, 10)).toBe(0.5);
    expect(fraction(20, 10)).toBe(1);
    expect(fraction(-3, 10)).toBe(0);
  });

  it('is 0 when the maximum is not positive', () => {
    expect(fraction(5, 0)).toBe(0);
  });
});
