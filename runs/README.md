# Runs

Logs of real nights, as Moku wrote them. Each line of `run.jsonl` is one step with its UTC time.

| Run | Repo | From | To | Result |
| --- | --- | --- | --- | --- |
| [2026-12-23-nchat](2026-12-23-nchat/run.jsonl) | omraval18/nchat-moku-test | 21:35 IST | 23:20 IST | 7 jobs: 5 pull requests ready, 2 left for a person |

The jobs were done after 14 minutes. The program then waited for new ones until its time was over. At 21:44 IST it was killed in the middle of a fix and started again, and it went on from its checkpoint (`resume` in the log).
