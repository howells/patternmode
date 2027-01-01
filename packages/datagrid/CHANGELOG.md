# @patternmode/datagrid

## 0.1.4

### Patch Changes

- Updated dependencies [4afb781]
  - @patternmode/filters@0.1.3

## 0.1.3

### Patch Changes

- 0c7497d: Keep column choices and small page sizes from a shared URL. Leave the page and query alone when a filter stays the same. Fix Shift selection, selected cells and narrow selection, sorting and column controls. Align resize handles with their columns on phones and make resize and reorder targets easier to hit.
- Updated dependencies [53f1d90]
- Updated dependencies [0c7497d]
  - @patternmode/filters@0.1.2

## 0.1.2

### Patch Changes

- 60c50ac: `DataGridCellText` sits on the same line as the plain text in the cells beside it. Cut text was 2px higher.
- 15a6d64: Require zod 4.6.6 or later, which fixes memory exhaustion when validating oversized constrained collections.
- Updated dependencies [15a6d64]
  - @patternmode/filters@0.1.1

## 0.1.1

### Patch Changes

- Sorting from a column's header menu now sorts by that column alone. It used to add the column after the sorts already in force, where it only settled their ties. The toolbar's "Sort" still adds more.

  Filter options no longer show counts when the server does the filtering, as the grid holds only one page of rows to count.
