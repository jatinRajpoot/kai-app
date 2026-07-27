## 2024-07-27 - [React.memo invalidation from parent handlers]
**Learning:** `React.memo` on list items (like `TaskRow`) is completely useless if the parent component (like `TasksContent`) passes down inline functions or functions not wrapped in `useCallback`. This breaks referential equality, causing the child to re-render whenever the parent renders (e.g. from typing in a search filter), negating the performance benefits of `memo`.
**Action:** Always wrap handler functions passed to `memoized` list items in `useCallback`.
