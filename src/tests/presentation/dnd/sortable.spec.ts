/*
 * sortable: SortableJS on a list, the element put back after a drop, the new position handed over
 */

import Sortable from 'sortablejs';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { sortable } from '../../../presentation/dnd/sortable';

/** A list of items a, b, c, and its Sortable instance */
function list(onmove = vi.fn()) {
  const node = document.createElement('ul');
  node.innerHTML = '<li data-id="a">A</li><li data-id="b">B</li><li data-id="c">C</li>';
  document.body.append(node);
  const detach = sortable({ group: 'owned', onmove })(node);
  const instance = Sortable.get(node);
  if (instance === undefined) throw new Error('Sortable was not set up');
  return { node, detach, instance, onmove };
}

function ids(node: HTMLElement): string[] {
  return [...node.children].map((child) => child.getAttribute('data-id') ?? '');
}

/**
 * Plays a drag as SortableJS does: onStart, the element moved in the DOM, then onEnd
 */
function drag(instance: Sortable, node: HTMLElement, oldIndex: number, newIndex: number): void {
  const item = node.children[oldIndex];
  if (!(item instanceof HTMLElement)) throw new Error('No such item');
  const event = { item, oldIndex, newIndex } as unknown as Sortable.SortableEvent;
  instance.options.onStart?.(event);
  const target = node.children[newIndex];
  item.remove();
  node.insertBefore(item, newIndex > oldIndex ? (target?.nextSibling ?? null) : (target ?? null));
  instance.options.onEnd?.(event);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('sortable', () => {
  it('sets SortableJS up on the list: nothing leaves it, nothing comes in', () => {
    const owned = list();
    const other = list();
    // SortableJS turns the group option into these checks (sortable.esm.js, _prepareGroup)
    const group = owned.instance.option('group') as unknown as {
      name: string;
      checkPull: (to: Sortable, from: Sortable) => boolean;
      checkPut: (to: Sortable, from: Sortable) => boolean;
    };
    expect(group.name).toBe('owned');
    expect(group.checkPull(other.instance, owned.instance)).toBe(false);
    expect(group.checkPut(owned.instance, other.instance)).toBe(false);
  });

  it('hands over the dropped element and its new position, and puts it back for Svelte', () => {
    const { node, instance, onmove } = list();
    drag(instance, node, 2, 0);
    expect(onmove).toHaveBeenCalledWith('c', 0);
    expect(ids(node)).toEqual(['a', 'b', 'c']);
    drag(instance, node, 0, 2);
    expect(onmove).toHaveBeenLastCalledWith('a', 2);
    expect(ids(node)).toEqual(['a', 'b', 'c']);
  });

  it('does nothing when the element is dropped where it was', () => {
    const { node, instance, onmove } = list();
    drag(instance, node, 1, 1);
    expect(onmove).not.toHaveBeenCalled();
    instance.options.onEnd?.({ item: node.children[0], oldIndex: undefined, newIndex: 1 } as unknown as Sortable.SortableEvent);
    expect(onmove).not.toHaveBeenCalled();
  });

  it('ignores an element without data-id', () => {
    const { node, instance, onmove } = list();
    node.children[0]?.removeAttribute('data-id');
    drag(instance, node, 0, 1);
    expect(onmove).not.toHaveBeenCalled();
  });

  it('removes SortableJS with the element', () => {
    const { node, detach } = list();
    detach();
    expect(Sortable.get(node)).toBeFalsy();
  });
});
