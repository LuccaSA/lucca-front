# Universal attributes

## 2026-12-14 — The element that carries the role belongs to the consumer

Status: proposed

**Context** — A component that renders its role element itself (`<table>`, `<button>`…) decides which of its attributes can be reached. Universal attributes (`aria-label`, `aria-labelledby`, `aria-describedby`, `title`, `data-*`…) set on the component tag stay on the host, an element with no role, where they have no effect. The simpler the markup a component asks for, the fewer possibilities it leaves.

**Decision** — The consumer writes the native element that carries the role, and the component applies itself to it, as `luButton` does on a native `<button>`:

- Any native or ARIA attribute then works as on plain HTML, with nothing to forward.
- When the component needs elements around the role element (scroll container, pagination…), it keeps them and projects the consumer’s element inside: `<lu-data-table-wrapper><table luDataTable>…</table></lu-data-table-wrapper>`, and the same for `lu-index-table-wrapper`. Its name then takes a `-wrapper` suffix, so that it is not mistaken for the role element written inside.
- Components that serve the same need take the same shape, even when one of them could do without its wrapper.
- Moving an existing component to this shape comes with an `ng update` schematic.

**Rejected options** — Forwarding universal attributes from the host to the role element:

- Through inputs aliased to the attribute names, component by component: the list of attributes is never complete, and every component would have to wire it.
- Through a shared directive in `hostDirectives`: a single list, but still a list to keep up with every attribute someone needs.
