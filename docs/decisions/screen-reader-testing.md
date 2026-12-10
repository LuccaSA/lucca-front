# Screen-reader testing

## 2026-12-10 — Screen readers used for automated testing

Status: accepted

**Context** — Usual automated tests (unit, e2e, axe) never launch a screen reader: at best, they read the accessibility tree. A change that affects what assistive technologies announce also has to be heard. An automated screen-reader test drives a reader through a journey and records what it announces. Each extra screen reader costs setup and testing time.

**Decision** — The same journey under NVDA + Firefox and under VoiceOver + Safari, for the best balance between time spent and effectiveness. A responsive change is tested with these readers in a narrow window: the media and container queries are the same.

**Consequences** — The PR shows what each reader announced: a visible summary, the detail folded. Manual tests are left to the choice of whoever makes the change.

**Rejected options** —

- A single desktop reader: NVDA and VoiceOver diverge (for instance, an option’s “selected” state announced at different moments), and they are the pairs auditors use.
- iOS VoiceOver: only its keyboard commands can be driven, not its gestures (double tap, rotor, touch exploration).
- JAWS: the automation tools in use cannot drive it, it is costly (paid license and extra testing time) and hard to learn. This extra cost is not justified, given the effort already put into accessibility.
- TalkBack: unreliable in the emulator, and outside the scope of Lucca’s accessibility audits, which cover desktop web only.

**Revisit if** — Bugs went unnoticed with these two readers, for instance reported by an audit or by users of JAWS, TalkBack or iOS VoiceOver.
