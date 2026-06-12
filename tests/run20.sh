#!/bin/bash
cd "$(dirname "$0")/.."
# Coordinate contract first — real three.js math, no DOM stub. A green smoke
# suite says nothing about orientation (see COORDINATES.md, "the trap").
node tests/orientation.test.mjs || { echo "RESULT: orientation contract FAILED"; exit 1; }
node tests/pure.test.js >/dev/null || { echo "RESULT: pure suite FAILED"; exit 1; }
pass=0
fail=0
for i in $(seq 1 20); do
  out=$(node tests/smoke.test.js 2>&1)
  last=$(echo "$out" | tail -1)
  if echo "$last" | grep -q "0 failed"; then
    pass=$((pass+1))
  else
    fail=$((fail+1))
    echo "--- run $i: $last"
    echo "$out" | grep FAIL
  fi
done
echo "RESULT: $pass pass / $fail fail"
