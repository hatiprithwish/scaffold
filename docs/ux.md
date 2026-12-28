# UX contract

What every screen must do. The notes pages follow it; copy them.

## Before adding anything

- One job, one form. If the app already does this job somewhere, use that component and that wording. A second way to do the same thing needs a decision (`docs/decisions.md`).
- The default for a new control is no. Add it when a user can't finish the job without it.
- One primary button per screen.

## States

Every view that loads data has all of these, not only the one with data:

| State           | What it shows                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------- |
| Loading         | A skeleton the size of the content. The page header is already there.                                     |
| Empty           | What belongs here, with the action that adds the first one in view.                                       |
| Filtered empty  | That the filter matches nothing, and a way to clear it.                                                   |
| Error           | What couldn't be loaded, and Try again (`LoadError`). A failed background refresh keeps the data on show. |
| Not found       | That it doesn't exist or was deleted. No retry.                                                           |
| Saving          | The button is disabled and says so. A failed save keeps what was typed.                                   |
| Long or crowded | Long text truncates or wraps; it never pushes a control off screen.                                       |

## Layout

- Nothing moves on its own: loading, hovering and saving never shift what is already on screen.
- Works at 375 px wide, with no sideways scrolling.
- Touch targets are at least 44 × 44 px on touch screens (the stylesheet does this for buttons).

## Destructive actions

- Delete at once and offer Undo in the toast. No "Are you sure?".
- Only what can't be undone (deleting an account) asks first, in a `Dialog` that names what is lost.

## Look and access

- Colours come from the theme tokens (`bg-muted`, `text-destructive`), never a palette class (`bg-red-500`) or a hex value. Check light and dark.
- Colour is never the only signal.
- Everything works by keyboard, with visible focus. An icon-only button has an `aria-label`.
- Say what happened and what to do next, in plain words. No error codes, no "Oops".
