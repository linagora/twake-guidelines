---
name: twake-before-coding
description: Use at the start of a coding task on a Twake/Cozy project ("add a feature", "fix this", "make Drive do X"), before twake-start and before writing any code, when the person may be outside the Twake dev team. Sorts the request into bug fix, small feature or cross-app feature, and sends a cross-app feature without intents to an ADR on linagora/twake-adr first.
---

# Before coding on Twake

Before you or your agents write code, ask the person whether they are in the Twake dev team, unless you already know. A member of the team skips this skill.

Otherwise, sort the request with them. Ask these questions in order and stop at the first yes:

1. Is it only a bug fix? Code it, following the Twake skills that apply.
2. Is it only a small new feature, inside one app? Code it, following the Twake skills that apply. It works at phone, tablet and desktop sizes (`twake-ux`, Phone, tablet and desktop).
3. Does it involve more than one app (cross-app)?
   - Through intents and token exchange: code it, following `twake-app-integrations`.
   - Any other way: write an ADR on [linagora/twake-adr](https://github.com/linagora/twake-adr) first, following its [Writing an ADR](https://github.com/linagora/twake-adr/blob/b4906f7d2b323fffb34849dfe74d244d6d8fd6ec/README.md#writing-an-adr) steps. Write the code once the ADR is Accepted.

When no answer is yes (a large feature, a change to the platform), stop and tell the person to ask the Twake dev team before any code.

Before you code, cut the branch with `twake-start`.
