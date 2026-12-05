# Architecture

- Workspace selection is a session-scoped presentation layer over the existing permission system; workspace filtering must never replace the route permission guards or server-side access rules.
- Shoe size ranges: items.size_scale ('39-45' | '6-10') relabels the existing size_39..size_45 columns via src/lib/sizeScale.ts (6-10 uses columns 39..43); why: keeps stock and invoice storage unchanged.
