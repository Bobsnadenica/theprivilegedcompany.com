# Aurelia · play-credit scratch cards

Static English and Bulgarian demo. Serve the repository over HTTP and open
`/dev/aurelia/`. The project has no wallet connection, deposits, cash value,
transfers, withdrawals or server ledger. A tab starts with 100.00 credits.
Resetting the session clears all results and any unfinished ticket.

## Probability model v1

All designs use the same probability table. Symbol names vary by design.
The in-game prize table lists the exact faces for the selected ticket. One draw is made at purchase.
The browser samples a 32-bit unsigned integer with `crypto.getRandomValues`,
discards values at or above 4,294,900,000, and takes the remainder modulo
100,000. Each accepted draw number has 42,949 possible input values.
The credited payout includes any returned stake. Net result = payout − price.

| Draw (inclusive) | Example symbol (Lucky Seven) | Count | Gross payout / price | Probability |
|---|---|---:|---:|---:|
| 0–35,999 | None | No triple | 0× | 36% |
| 36,000–70,999 | Heart | 3 | 0.5× | 35% |
| 71,000–87,999 | Clover | 3 | 1× | 17% |
| 88,000–95,999 | Star | 3 | 2× | 8% |
| 96,000–98,999 | Bell | 4 | 5× | 3% |
| 99,000–99,899 | Ruby | 4 | 20× | 0.9% |
| 99,900–99,998 | Crown | 5 | 100× | 0.099% |
| 99,999 | Seven | All | 1,600× | 0.001% |

Theoretical return per credit is
`0.35×0.5 + 0.17 + 0.08×2 + 0.03×5 + 0.009×20 + 0.00099×100 + 0.00001×1600 = 0.95`.
Expected net loss per credit is 0.05. Any payout occurs on 64% of tickets,
a net loss on 71%, break-even on 17% and net profit on 12%.
Independent trials can vary widely. No short-run return is guaranteed.

These are original design probabilities. Symbols are **not independent draws**.
The chosen tier determines a single matching group. The remaining spots come
from a shuffled bag containing two copies of each other symbol. The full board
is shuffled again. Reveal order, speed, previous results, balance, card design
and session history have no effect on the draw. Only the final reveal settles
the ticket. Auto reveal opens one ticket. It never buys another.

## Verification and trust boundary

Compare the draw number in session history with the ranges above, then
multiply the ticket price by its payout multiplier. Values are computed in
integer hundredths. Run `node --test dev/scripts/test-aurelia.mjs` from the
repository root to enumerate every draw and test the layouts and settlement.
The tests check the implementation against the table, not a random sample.

The board is visible to anyone inspecting the client. A player can change
local state. The history is not proof of fairness or a trusted account record.
This version is solely a simulation, with no real payment integration.
Never use the client draw, balance, or history to settle anything of value.
