"""Freeze a permutation of existing future grids; never rewrite catalog content."""
import json
import random
from pathlib import Path

EPOCH = "2026-12-24"  # Leave every globally reachable current/historical day intact.
ROOT = Path(__file__).resolve().parent.parent


def spread(puzzles):
    dates = sorted(puzzles)
    first = next(i for i, day in enumerate(dates) if day >= EPOCH)
    answers = [set(e["answer"] for e in puzzles[d]["entries"]) for d in dates]
    overlap = [[len(a & b) for b in answers] for a in answers]
    edges = [(i, j, 15 - (i - j)) for i in range(first, len(dates))
             for j in range(max(0, i - 14), i)]

    def cost(order):
        return sum(overlap[order[i]][order[j]] ** 3 * weight for i, j, weight in edges)

    rng = random.Random(20261224)
    best = list(range(len(dates)))
    best_cost = cost(best)
    # Different deterministic tie-breaks avoid a single greedy dead end.
    for _ in range(8):
        order = list(range(first))
        remaining = list(range(first, len(dates)))
        rng.shuffle(remaining)
        while remaining:
            candidate = min(remaining, key=lambda c: sum(
                overlap[c][p] ** 3 * (15 - lag)
                for lag, p in enumerate(reversed(order[-14:]), 1)))
            order.append(candidate)
            remaining.remove(candidate)
        value = cost(order)
        if value < best_cost:
            best, best_cost = order, value
    affected = {(a, b): [(i, j, w) for i, j, w in edges if a in (i, j) or b in (i, j)]
                for a in range(first, len(dates)) for b in range(a + 1, len(dates))}
    for _ in range(5000):
        a, b = sorted(rng.sample(range(first, len(dates)), 2))
        local = affected[a, b]
        before = sum(overlap[best[i]][best[j]] ** 3 * w for i, j, w in local)
        best[a], best[b] = best[b], best[a]
        after = sum(overlap[best[i]][best[j]] ** 3 * w for i, j, w in local)
        if after >= before:
            best[a], best[b] = best[b], best[a]

    def weekly(order):
        counts = [overlap[order[i]][order[j]] for i in range(first, len(dates))
                  for j in range(max(0, i - 7), i)]
        return {"total": sum(counts), "max": max(counts)}

    return ({dates[i]: dates[best[i]] for i in range(first, len(dates))},
            {"before": weekly(list(range(len(dates)))), "after": weekly(best),
             "weightedBefore": cost(list(range(len(dates)))), "weightedAfter": cost(best)})


if __name__ == "__main__":
    schedules, report = {}, {}
    for file in sorted((ROOT / "src/lib/mini/catalogs-v2").glob("*.json")):
        schedules[file.stem], report[file.stem] = spread(json.loads(file.read_text())["puzzles"])
    target = ROOT / "src/lib/mini/schedule-spread-v1.json"
    target.write_text(json.dumps({"epoch": EPOCH, "languages": schedules}, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(report, ensure_ascii=False, indent=2))