import { describe, expect, it } from 'vitest';
import { assert } from './assert';

describe('assert', () => {
  it('does nothing when the condition holds', () => {
    expect(() => {
      assert(1 + 1 === 2, 'math works');
    }).not.toThrow();
  });

  it('throws with the message when the condition fails', () => {
    expect(() => {
      assert(false, 'root element missing');
    }).toThrow('Assertion failed: root element missing');
  });

  it('treats null and undefined as failures', () => {
    expect(() => {
      assert(null, 'null value');
    }).toThrow();
    expect(() => {
      assert(undefined, 'undefined value');
    }).toThrow();
  });
});
