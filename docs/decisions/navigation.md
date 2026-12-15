# navigation

## 2026-12-08 — A page change is a new history entry

Status: proposed

**Context** — In a single-page application, the router changes the URL without reloading the document. We need to know which of these changes are page changes, since they decide the page title and how assistive technologies learn that the page has changed.

**Decision** — A navigation that adds a history entry, or goes back or forward to another entry, is a page change, and changes the page title:

- The title identifies what the history entry identifies: screen, resource, search terms, current page of a pagination.
- A URL replaced without a new history entry, like a filter synced in the URL, does not change the title. Focus stays on the control used, and the result is announced as a status message.
- Two navigations add an entry without changing the page title: a navigation within a routed dialog (opening, closing, change of view), since the dialog opens over the page, and a link to an anchor in the same page, which moves to the targeted section.

**Consequences** — Every history entry has its own title, except routed dialogs and anchors in the same page:

- A shareable pagination is a navigation: its title includes the current page. Without a URL, it moves focus to the relevant place and announces the current page through a live region.
- A horizontal navigation is a navigation: each entry changes the title. Tabs manage focus themselves and do not touch the history.

**Sources** — Prisme, [Identification des pages](https://prisme.lucca.io/94310e217/v/66338/p/838beb); Orange, [Recommendations for Single Page Applications](https://a11y-guidelines.orange.com/en/articles/single-page-app/) (2025); RGAA 7.5 and 8.6.

## 2026-12-08 — Focus a hidden page title after a page change

Status: proposed

**Context** — After a page change, screen readers do not announce the new page, and focus stays on the activated link, or is lost if the link is gone. The next Tab then starts from the middle of the new page.

**Decision** — After a page change, focus goes to a hidden page title at the start of the document:

- A visually hidden element, focusable by script (`tabindex="-1"`), is the first content of `body`, followed by the skip links.
- It is empty on load: the browser already announces the title, and an empty element is not read. Its text, the page title, is written on every page change, right before focus.

**Consequences** — The title is read once, and the next Tab reaches the skip links, as after a real page load. The focus indicator stays invisible until the next Tab, since the focused element is hidden: a deliberate departure from RGAA criterion 10.7 (visible focus).

**Rejected options** — Two other targets are common:

- Announcing the title through a live region without moving focus, as several frameworks do: Tab and the reading cursor stay at the previous position, and an announcement can be interrupted by another one.
- Focusing the page `h1`, as most sources recommend: the `h1` and the page title do not carry the same information.

**Sources** — Access42, [Accessibilité : comment gérer le rechargement de page dans les « Single Page Applications » ?](https://access42.net/accessibilite-rechargement-page-single-page-applications/) (2019, updated in 2025); Gatsby, [What we learned from user testing of accessible client-side routing techniques](https://www.gatsbyjs.com/blog/2019-07-11-user-testing-accessible-client-routing) (2019); BBC GEL, [Routing](https://bbc.github.io/gel/foundations/routing); Deque, [Routage accessible dans les frameworks JavaScript](https://www.deque.com/fr/blog/accessible-routing-in-javascript-frameworks/) (2020); RGAA 10.7 and 12.8.
