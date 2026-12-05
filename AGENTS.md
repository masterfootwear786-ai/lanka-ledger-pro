# Architecture

- Workspace selection is a session-scoped presentation layer over the existing permission system; workspace filtering must never replace the route permission guards or server-side access rules.
- Shoe size ranges: items.size_scale (values in SIZE_SCALES, src/lib/sizeScale.ts) relabels the existing size_39..size_45 columns in order; why: keeps stock and invoice storage unchanged. An Art No prefix (scaleFromArtNo) overrides the stored scale. Bills group lines by scale with a size heading row per group.
