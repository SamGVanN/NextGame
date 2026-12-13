/*
 * sortable
 * Drag and drop inside one list, with SortableJS, as a Svelte attachment ({@attach}).
 * SortableJS moves the element in the DOM, but Svelte owns that DOM: the element is put back where
 * it was, and the new position is handed over. The list is then drawn again from the stored order,
 * once the use case has saved it.
 */

import Sortable from 'sortablejs';

/**
 * Options of a sortable list
 * @interface
 */
interface SortableListOptions {
  /** Name of the list: an element cannot be dropped into another list */
  group: string;
  /**
   * Called when an element was dropped at another position
   * @param id The data-id of the element
   * @param newIndex Its new position among the elements of the list, from 0
   */
  onmove: (id: string, newIndex: number) => void;
}

/**
 * Makes the children of an element sortable. Each child carries a data-id attribute.
 * @param options The list and what to do after a move
 * @returns The attachment: it sets SortableJS up on the element, and removes it with the element
 */
function sortable(options: SortableListOptions) {
  return (node: HTMLElement) => {
    // Where the dragged element was, to put it back
    let nextSibling: Node | null = null;
    const instance = Sortable.create(node, {
      group: { name: options.group, pull: false, put: false },
      animation: 150,
      onStart(event) {
        nextSibling = event.item.nextSibling;
      },
      onEnd(event) {
        const { item, oldIndex, newIndex } = event;
        if (oldIndex === undefined || newIndex === undefined || oldIndex === newIndex) return;
        node.insertBefore(item, nextSibling);
        const id = item.dataset['id'];
        if (id !== undefined) options.onmove(id, newIndex);
      },
    });
    return () => instance.destroy();
  };
}

export { sortable };
export type { SortableListOptions };
