/** Wraps every table in a focusable region, so that wide tables scroll by keyboard. */
export function rehypeScrollableTables() {
  const wrapTables = (node) => {
    node.children = node.children?.map((child) => {
      if (child.type !== 'element' || child.tagName !== 'table') {
        wrapTables(child);
        return child;
      }
      return {
        type: 'element',
        tagName: 'div',
        properties: {
          className: ['table-scroll'],
          role: 'region',
          ariaLabel: 'Table',
          tabIndex: 0,
        },
        children: [child],
      };
    });
  };
  return wrapTables;
}
