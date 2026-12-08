/**
 * The DSA track's Docker lab: measure complexity instead of reciting it.
 * Plain Python 3.13 in a container, and a second container with only 100 MB
 * of memory to show why heaps and external sorts exist.
 */

import { verifyNothingLeft } from '@/lib/course/labs/shared';
import type { DockerLab } from '@/types/course';

const COMPOSE = `name: delab-dsa
services:
  py:
    image: python:3.13-slim
    working_dir: /lab
    volumes:
      - ./:/lab:ro
      - data:/data
  # The same Python with 100 MB of memory and no swap.
  small:
    image: python:3.13-slim
    working_dir: /lab
    mem_limit: 100m
    memswap_limit: 100m
    volumes:
      - ./:/lab:ro
      - data:/data
volumes:
  data:`;

const PAIRS = `"""Count pairs that sum to a target: nested loops against a hash map."""

import random
import time
from collections import Counter


def pairs_nested(nums, target):
    count = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                count += 1
    return count


def pairs_hash(nums, target):
    seen, count = Counter(), 0
    for x in nums:
        count += seen[target - x]
        seen[x] += 1
    return count


random.seed(1)
print(f"{'n':>6} {'nested':>9} {'hash':>9} {'pairs':>6}")
for n in (1000, 2000, 4000):
    nums = [random.randint(1, 1000) for _ in range(n)]
    t0 = time.perf_counter(); a = pairs_nested(nums, 1000); t1 = time.perf_counter()
    b = pairs_hash(nums, 1000); t2 = time.perf_counter()
    assert a == b
    print(f"{n:>6} {t1 - t0:>8.3f}s {t2 - t1:>8.4f}s {a:>6}")`;

const WINDOW = `"""Maximum of every window of k values: rescan each window, or a monotonic deque."""

import random
import time
from collections import deque


def window_max_rescan(values, k):
    return [max(values[i - k + 1 : i + 1]) for i in range(k - 1, len(values))]


def window_max_deque(values, k):
    out, q = [], deque()  # q holds indexes; their values decrease from left to right
    for i, v in enumerate(values):
        while q and values[q[-1]] <= v:
            q.pop()
        q.append(i)
        if q[0] <= i - k:
            q.popleft()
        if i >= k - 1:
            out.append(values[q[0]])
    return out


random.seed(2)
values = [random.randint(1, 10**6) for _ in range(100_000)]
for k in (100, 1000, 5000):
    t0 = time.perf_counter(); a = window_max_rescan(values, k); t1 = time.perf_counter()
    b = window_max_deque(values, k); t2 = time.perf_counter()
    assert a == b
    print(f"k={k:<5} rescan {t1 - t0:6.2f}s   deque {t2 - t1:6.3f}s")`;

const MAKE_NUMBERS = `"""Write 4 million random integers, one per line, to /data/numbers.txt."""

import random

random.seed(3)
with open("/data/numbers.txt", "w") as handle:
    for _ in range(4_000_000):
        handle.write(f"{random.randint(0, 10**9)}\\n")
print("wrote /data/numbers.txt")`;

const TOPK = `"""The 5 largest numbers in a file, with a heap of 5. Memory does not grow with the file."""

import heapq
import resource


def numbers(path):
    with open(path) as handle:
        for line in handle:
            yield int(line)


print(heapq.nlargest(5, numbers("/data/numbers.txt")))
print(f"peak memory {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024} MB")`;

const SORT_ALL = `"""Sort the whole file in memory."""

nums = sorted(int(line) for line in open("/data/numbers.txt"))
print("first", nums[:3], "last", nums[-3:])`;

const EXTERNAL_SORT = `"""External merge sort: sort chunks that fit, write them, then merge the sorted runs."""

import heapq
import os
import resource

CHUNK = 500_000
runs = []
with open("/data/numbers.txt") as handle:
    while True:
        chunk = [int(line) for _, line in zip(range(CHUNK), handle)]
        if not chunk:
            break
        chunk.sort()
        path = f"/data/run_{len(runs)}.txt"
        with open(path, "w") as out:
            out.writelines(f"{n}\\n" for n in chunk)
        runs.append(path)

files = [open(path) for path in runs]
first, last, count = [], [], 0
for n in heapq.merge(*((int(line) for line in f) for f in files)):
    if count < 3:
        first.append(n)
    last = (last + [n])[-3:]
    count += 1
for f in files:
    f.close()
for path in runs:
    os.remove(path)
print(f"{len(runs)} runs merged, {count} numbers")
print("first", first, "last", last)
print(f"peak memory {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss // 1024} MB")`;

const CAPACITY = `"""Smallest hourly capacity that finishes every job, in order, within 8 hours.

Binary search on the answer: if capacity C works, every C' > C works too.
"""

import random

random.seed(4)
jobs = [random.randint(10, 400) for _ in range(200)]
HOURS = 8


def hours_needed(capacity):
    hours, load = 1, 0
    for job in jobs:
        if load + job > capacity:
            hours, load = hours + 1, 0
        load += job
    return hours


checks = 0
lo, hi = max(jobs), sum(jobs)
while lo < hi:
    mid = (lo + hi) // 2
    checks += 1
    if hours_needed(mid) <= HOURS:
        hi = mid
    else:
        lo = mid + 1
print(f"capacity {lo} per hour, found with {checks} checks")
print(f"a linear scan from {max(jobs)} would need {lo - max(jobs) + 1} checks")`;

const TASKS = `"""Order pipeline tasks so each runs after its upstreams (Kahn's algorithm).

python tasks.py          the real DAG
python tasks.py --cycle  someone adds publish -> extract
"""

import sys
from collections import deque

edges = {
    "extract": ["clean"],
    "clean": ["join", "quality"],
    "dims": ["join"],
    "join": ["aggregate"],
    "quality": ["publish"],
    "aggregate": ["publish"],
    "publish": [],
}
if "--cycle" in sys.argv:
    edges["publish"].append("extract")

indegree = {node: 0 for node in edges}
for targets in edges.values():
    for target in targets:
        indegree[target] += 1

ready = deque(sorted(node for node, d in indegree.items() if d == 0))
order = []
while ready:
    node = ready.popleft()
    order.append(node)
    for target in sorted(edges[node]):
        indegree[target] -= 1
        if indegree[target] == 0:
            ready.append(target)

if len(order) < len(edges):
    stuck = sorted(node for node, d in indegree.items() if d > 0)
    print("cycle: these tasks can never start:", ", ".join(stuck))
    sys.exit(1)
print(" -> ".join(order))`;

const EDIT = `"""Edit distance between two column names: plain recursion against dynamic programming."""

import sys
from functools import lru_cache

sys.setrecursionlimit(10_000)
a, b = "rider_name", "name_rider"
calls = 0


def naive(i, j):
    global calls
    calls += 1
    if i == len(a):
        return len(b) - j
    if j == len(b):
        return len(a) - i
    if a[i] == b[j]:
        return naive(i + 1, j + 1)
    return 1 + min(naive(i + 1, j), naive(i, j + 1), naive(i + 1, j + 1))


@lru_cache(maxsize=None)
def memo(i, j):
    if i == len(a):
        return len(b) - j
    if j == len(b):
        return len(a) - i
    if a[i] == b[j]:
        return memo(i + 1, j + 1)
    return 1 + min(memo(i + 1, j), memo(i, j + 1), memo(i + 1, j + 1))


print(f"naive: distance {naive(0, 0)} after {calls:,} calls")
print(f"memo:  distance {memo(0, 0)} after {memo.cache_info().misses} distinct subproblems")`;

const LRU = `"""An LRU cache with O(1) get and put, on an OrderedDict."""

from collections import OrderedDict


class LRUCache:
    def __init__(self, capacity):
        self.capacity, self.items = capacity, OrderedDict()

    def get(self, key):
        if key not in self.items:
            return None
        self.items.move_to_end(key)  # now the most recently used
        return self.items[key]

    def put(self, key, value):
        self.items[key] = value
        self.items.move_to_end(key)
        if len(self.items) > self.capacity:
            evicted, _ = self.items.popitem(last=False)
            print(f"  evict {evicted}")


cache = LRUCache(2)
cache.put("a", 1)
cache.put("b", 2)
assert cache.get("a") == 1      # a is fresh now, b is the oldest
cache.put("c", 3)               # evicts b
assert cache.get("b") is None
cache.put("d", 4)               # evicts a
assert list(cache.items) == ["c", "d"]
print("all LRU checks passed, keys now", list(cache.items))`;

export const LAB: DockerLab = {
  track: 'dsa',
  title: 'Measure complexity instead of reciting it',
  scenario:
    'An interviewer asks for the complexity of your solution, and then asks what happens when the input does not fit in memory. You time a quadratic and a linear answer side by side, run a heap and an external sort in a container with only 100 MB, find an answer by binary search, catch a cycle in a task graph, and watch memoisation collapse an exponential recursion.',
  minutes: 55,
  images: [
    {
      ref: 'python:3.13-slim',
      why: 'Plain Python 3.13: the standard library is all a coding round allows.',
    },
  ],
  memoryGb: 1,
  ports: [],
  files: [
    {
      name: 'compose.yaml',
      about: 'Python 3.13, and the same with a 100 MB memory limit.',
      content: COMPOSE,
    },
    { name: 'pairs.py', about: 'Pair counting: nested loops against a hash map.', content: PAIRS },
    {
      name: 'window.py',
      about: 'Window maximum: rescan against a monotonic deque.',
      content: WINDOW,
    },
    {
      name: 'make_numbers.py',
      about: 'Writes 4 million integers into the data volume.',
      content: MAKE_NUMBERS,
    },
    { name: 'topk.py', about: 'Top 5 with a heap of size 5, streaming the file.', content: TOPK },
    { name: 'sort_all.py', about: 'Sorts the whole file in memory.', content: SORT_ALL },
    {
      name: 'external_sort.py',
      about: 'Sorts in chunks and merges the runs with a heap.',
      content: EXTERNAL_SORT,
    },
    { name: 'capacity.py', about: 'Binary search on the answer.', content: CAPACITY },
    {
      name: 'tasks.py',
      about: 'Topological order of pipeline tasks, with a cycle switch.',
      content: TASKS,
    },
    {
      name: 'edit.py',
      about: 'Edit distance: plain recursion against memoisation.',
      content: EDIT,
    },
    { name: 'lru.py', about: 'An LRU cache with O(1) operations, and its checks.', content: LRU },
  ],
  steps: [
    {
      title: 'Quadratic against linear, timed',
      body: 'State the complexity first, then prove it. Doubling «n» should double a linear time and quadruple a quadratic one. The hash map trades memory for time: one pass, and a lookup for the partner of each number.',
      lessons: ['coding-round-method', 'hashing-pointers-windows'],
      predict: 'The nested version takes T seconds for 1000 numbers. About how long for 4000?',
      shell: `docker compose run --rm py python pairs.py`,
      check:
        'Three rows. In our run the nested time went 0.031 s, 0.143 s, 0.677 s: about 4 to 5 times per doubling, as O(n²) predicts. The hash time stayed around 2 ms. Both agree on the pair count: 452, 1923 and 7980.',
    },
    {
      title: 'Sliding window: a monotonic deque',
      body: 'Rescanning each window costs O(n·k). The deque keeps only indexes whose values could still be a maximum, in decreasing order, so each index enters and leaves once: O(n). The gap grows with «k».',
      lessons: ['hashing-pointers-windows', 'stacks-queues-heaps'],
      shell: `docker compose run --rm py python window.py`,
      check:
        'In our run the rescan took 0.19 s, 1.37 s and 6.75 s as «k» grew, and the deque took 0.023 s every time: its cost does not depend on «k».',
    },
    {
      title: 'Top K with a heap, in 100 MB',
      body: 'For the K largest of N items, a heap of size K costs O(N log K) time and O(K) memory. The numbers stream through a generator, so the file can be any size.',
      lessons: ['stacks-queues-heaps'],
      shell: `docker compose run --rm py python make_numbers.py
docker compose run --rm small python topk.py; echo "exit code $?"`,
      check:
        '«wrote /data/numbers.txt», then «[999999820, 999999659, 999999481, 999999451, 999999210]», «peak memory 11 MB» or close, and «exit code 0».',
    },
    {
      title: 'Break it: sort a file bigger than memory',
      kind: 'break',
      body: '«sorted» needs every number in memory at once. Four million Python ints and the list that holds them need well over 100 MB, so the container is killed. The fix is how databases and Spark sort: sort chunks that fit, spill them to disk as sorted runs, then merge the runs with a heap.',
      lessons: ['stacks-queues-heaps', 'coding-round-method'],
      predict: 'The file is about 39 MB on disk. Will «sorted» finish in 100 MB?',
      shell: `docker compose run --rm small python sort_all.py; echo "exit code $?"
docker compose run --rm small python external_sort.py; echo "exit code $?"`,
      check:
        '«sort_all.py» prints nothing and ends with «exit code 137»: the out-of-memory killer. «external_sort.py» prints «8 runs merged, 4000000 numbers», «first [242, 819, 1282]», a peak memory of about 49 MB, and «exit code 0»: the size of one chunk, not of the file.',
    },
    {
      title: 'Binary search on the answer',
      body: 'When «does capacity C work?» is yes for every C above some threshold, you can binary search the threshold instead of the data. Each check is O(n), and there are only O(log range) checks.',
      lessons: ['binary-search'],
      shell: `docker compose run --rm py python capacity.py`,
      check:
        '«capacity 4710 per hour, found with 16 checks», against «4319 checks» for a linear scan from the largest job.',
    },
    {
      title: 'Order tasks, then break it with a cycle',
      kind: 'break',
      body: 'Kahn’s algorithm repeatedly runs the tasks with no unfinished upstream. This is how Airflow and dbt order a DAG. If some tasks never reach zero upstreams, they are in a cycle, and the graph is not a DAG at all.',
      lessons: ['trees-and-graphs'],
      shell: `docker compose run --rm py python tasks.py
docker compose run --rm py python tasks.py --cycle; echo "exit code $?"`,
      check:
        'First a valid order: «dims -> extract -> clean -> join -> quality -> aggregate -> publish». With the cycle: «cycle: these tasks can never start: aggregate, clean, extract, join, publish, quality» and «exit code 1». Only «dims» could run: everything else waits on the loop.',
    },
    {
      title: 'Memoisation turns exponential into polynomial',
      body: 'The plain recursion solves the same subproblem again and again. A cache keyed by «(i, j)» solves each one once: at most 11 × 11 of them here. That is the whole idea of dynamic programming. Fuzzy column matching between two schemas is a real use.',
      lessons: ['dynamic-programming'],
      shell: `docker compose run --rm py python edit.py`,
      check:
        'Both print distance 8. The naive version needs «3,145,777 calls», the memoised one solves only 96 distinct subproblems and answers instantly.',
    },
    {
      title: 'Design an LRU cache',
      body: 'A classic small design question. An «OrderedDict» is a hash map plus a doubly linked list: «move_to_end» marks a key as fresh in O(1), and «popitem(last=False)» evicts the oldest in O(1). Say the linked-list idea out loud even when you use the library.',
      lessons: ['linked-lists-and-design'],
      shell: `docker compose run --rm py python lru.py`,
      check: "«evict b», «evict a», then «all LRU checks passed, keys now ['c', 'd']».",
    },
  ],
  cleanup: [
    {
      title: 'Remove the containers, the network and the data volume',
      body: 'The 39 MB file and its sorted runs live in the volume, so «down -v» removes them.',
      lessons: [],
      shell: `cd ~/de-labs/dsa
docker compose down -v`,
      check: '«Volume delab-dsa_data Removed» and «Network delab-dsa_default Removed».',
    },
  ],
  verify: verifyNothingLeft('dsa'),
};
