# Source files

The app in the folder above is built from these. Change them here, not in `index.html`.

| File | What it is |
|---|---|
| `pk.js` | The math: CrCl, k, levels, regimen choice, loading and pediatric doses |
| `ui.js` | Screens, entries, warnings and wording |
| `page.html` | Layout, colors and the About page |
| `github/` | Parts only the installable copy has: offline use, updates, install steps, sharing |
| `fonts/`, `icon.svg` | Inter font (only the characters used) and the app icon |
| `checks/` | Tests |

## Making a change

1. Edit the files here, and raise the version number near the end of `page.html`.
2. Run `python3 build.py`. It rewrites `index.html`, `sw.js` and `manifest.webmanifest` in the folder above. It also makes `claude-copy.html`, the version used as a Claude artifact.
3. Run `python3 checks/run.py`. Every line should say PASS. It takes a few minutes and needs Node with Playwright (`npm install playwright`, then `npx playwright install chromium`).
4. Commit and push to `main`. Phones with the app pick up the new version the next time they open it with signal.

If the icon changes, run `node icons.js` before `build.py`.

## Dosing rules worth knowing before you edit

These were chosen on purpose, and the tests expect them.

- AUC 400 to 600 first, then a trough of 10 to 20 (15 to 20 for meningitis), then a dose of 7.5 to 30 mg/kg, then q8h, q12h or q24h over q6h, q18h or q36h, then the trough closest to 10 to 15 (15 to 20 for meningitis), then 10 to 20 mg/kg.
- Children on First dose and Steady state use `pedRegimens`, the guideline's own method: the daily dose for an AUC of 500 at the current interval, or the one nearest to ln(40 / 10) / k + t. Trough goals: CNS 15 to 20, bone, joint and MRSA lung 10 to 20, others 7 or higher. Among doses that meet the goals, one within 22.5 mg/kg goes first. One dose per interval. The adult ranking above doesn't apply to them.
- No dose over 2,500 mg. Starting doses on Start are held to 4,500 mg a day at a BMI of 30 or more (`maxDay`); elsewhere the daily dose is only warned about above 4,500 mg.
- `early` and `earlyTrough` handle levels before steady state: they add up the doses given, using the real time from the load to the next dose (`gapL`), and solve for the one k that fits. `regimens` is unchanged by this.
- CrCl is held at 120 mL/min when estimating k. At 30 or below, dose by level.
- Infusions run 1 hour up to 1,000 mg, 1.5 hours for 1,250 mg, 2 hours for 1,500 to 2,000 mg, then 1 hour per 1,000 mg.
- Peaks and troughs use the infusion equation for everyone.
- A current dose that is already at goal is kept, and shows its measured peak and trough.
- The dose list ranks every dose with an AUC of 400 to 600 and a trough of 10 to 20 this way, across all intervals, and shows the best 5 in order. Up to 3 doses with a trough just under the goal (9.0 to 9.9, or 14.0 to 14.9 for meningitis) are listed below them. If no dose meets both goals, the best of those is suggested, and if there are none, the closest dose. The 1 mcg/mL margin is a judgment, not from the guideline, and doesn't apply to children.
- Impossible levels give no dose.

All test patients are made up. Keep real patient information out of this repository.
