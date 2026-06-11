#!/bin/bash
cd "$(dirname "$0")/.."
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
