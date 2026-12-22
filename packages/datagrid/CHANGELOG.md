# @patternmode/datagrid

## 0.1.1

### Patch Changes

- Sorting from a column's header menu now sorts by that column alone. It used to add the column after the sorts already in force, where it only settled their ties. The toolbar's "Sort" still adds more.

  Filter options no longer show counts when the server does the filtering, as the grid holds only one page of rows to count.
