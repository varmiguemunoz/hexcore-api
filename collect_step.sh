#!/bin/bash

STEP_NAME="$1"

RESULT_FILE="pipeline_results.txt"

if [ "$BITBUCKET_EXIT_CODE" -eq 0 ]; then
  STATUS="SUCCESS"
else
  STATUS="FAILED"
fi

echo "- ${STEP_NAME}: ${STATUS}" >> "$RESULT_FILE"
