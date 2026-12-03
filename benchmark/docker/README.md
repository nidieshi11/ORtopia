# ORtopia local evaluation · 1.0.0

Run the two evaluation steps on **one example**, the fixed-capacity operating room and recovery room scheduling problem P0012, small/I001. Requires Docker running Linux containers. The image supports x86-64 and ARM64. No model key, solver license or network connection is required after downloading the image.

```sh
docker pull ghcr.io/nidieshi11/ortopia-eval:1.0.0
docker run --rm --network none ghcr.io/nidieshi11/ortopia-eval:1.0.0 demo
```

**Image archive.** Alternatively, download the [release for your processor](https://github.com/nidieshi11/ORtopia/releases/tag/eval-v1.0.0) and check SHA256SUMS.txt. From the download directory run `docker load -i ortopia-eval-1.0.0-linux-amd64.tar` (Intel/AMD) or `docker load -i ortopia-eval-1.0.0-linux-arm64.tar` (Apple silicon/ARM64). Then run the demo command above. To build from this directory, run `docker build -t ghcr.io/nidieshi11/ortopia-eval:1.0.0 .`.

## Mathematical modeling

In the benchmark, a direct model call or an agent submits a reformulation for a problem. The assessment examines its validity across allowed business inputs. It checks feasibility, objective value and attainment, and recovery of an optimal original decision from each candidate optimum. Encoding or decoding cannot depend on first solving the original optimization. Proofs, formal checks where available, and counterexamples inform the assessment. Passing sample instances alone cannot establish this claim.

`modeling` illustrates one check on the example. One formulation explicitly chooses OR and PACU start times, subject to an immediate transfer. A second chooses the OR start and derives the PACU start by adding operating time. Both are independently enumerated for the example. They produce the same 252 schedules with matching costs. This finite check is scoped to the included instance.

## Solving

For a numeric instance the solver must return concrete decisions. An independent checker verifies feasibility and recomputes the objective before it is compared to the paired reference. For a nonzero reference, the directional gap is the nonnegative deterioration divided by the absolute reference. Strictly less than 1% passes. At zero reference, matching or improving it passes. The published cross-dataset comparison uses DeepSeek. The demo uses exhaustive search, so it is deterministic and free of API requirements. A single sample cannot regenerate the published dataset-wide percentage.

- `demo` runs both stages.
- `modeling` runs the finite comparison.
- `solve` prints a newly computed schedule as a JSON submission.
- `grade -` reads a schedule from standard input. The checker verifies its problem and instance hash, room and patient IDs, one operation per stage, integer starts, time bounds, immediate transfer and room occupancy, then computes fixed capacity and overtime costs. A passing schedule exits 0, a feasible schedule missing the target exits 1, and a malformed or infeasible submission exits 2.

Test the submission workflow in a terminal:

```sh
docker run --rm --network none ghcr.io/nidieshi11/ortopia-eval:1.0.0 solve | docker run --rm -i --network none ghcr.io/nidieshi11/ortopia-eval:1.0.0 grade -
```

To score your own schedule for this case, replace the first command with `cat submission.json` on Linux/macOS or `Get-Content -Raw submission.json` in PowerShell. Use the output of `solve` as the format example. The expected recomputed optimum is about 15.786256, with zero deterioration from the published reference at its displayed precision.

**Data scope.** The image ships only the [public P0012 numerical instance](https://github.com/nidieshi11/ORtopia/blob/c3c9eba17a2f962fe60f2cecf837a08f5a42c581/simulation/assets/replays/P0012/instance.json) and its [reference objective](https://github.com/nidieshi11/ORtopia/blob/c3c9eba17a2f962fe60f2cecf837a08f5a42c581/simulation/assets/replays/P0012/solution.json). It does not include a stored answer schedule, other problems, submissions, proof archives, API credentials or private repository files.