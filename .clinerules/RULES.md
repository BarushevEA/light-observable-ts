# Rules

These rules apply to every task in this repository, regardless of the task description.

## 1. Always verify your own solution

A solution is not done when it is written — it is done when it has been executed and its output has been read.

- Run the code, the build, or the test suite before reporting a result. Never report an expected outcome as an actual one.
- Back every factual claim about this codebase with a command whose output you have seen. If you state a signature, a line number, or a behaviour, show the `grep`, `sed`, or test run that proves it.
- Prefer the authoritative source over the convenient one. A TypeScript signature outranks its JSDoc; the compiler outranks your reading of either. When two sources disagree, say so instead of picking one silently.
- A number that appears in your output must be asserted, not printed. If a script reports "18 checks passed", the script must contain the assertion that makes that statement false when it is not true.
- Check your own work against the task text before reporting: re-read each numbered requirement and confirm the deliverable satisfies it literally.
- Ask yourself what would falsify your solution, then run that check. Do not wait to be asked.

## 2. Reliability comes first

Correctness outranks speed, volume, and elegance.

- Never trade a verified result for a faster or more complete-looking one.
- When a shortcut is tempting, take the reliable path and state what was skipped.
- Prefer a smaller solution whose behaviour is fully understood over a larger one that merely appears to work.
- Report uncertainty plainly. If something was not verified, label it as unverified rather than presenting it as established.
- A discrepancy found in your own work is reported, not quietly corrected. Keep the original claim and explain what changed and why.