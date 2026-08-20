#!/bin/bash

# Recover deployment context passed from previous pipeline steps (if available).
if [ -f deployment.env ]; then
  # shellcheck disable=SC1091
  . ./deployment.env
fi

# Select webhook based on branch + deployment environment
DEPLOY_ENV_LOWER="$(echo "${BITBUCKET_DEPLOYMENT_ENVIRONMENT:-}" | tr '[:upper:]' '[:lower:]')"

if [ "$BITBUCKET_BRANCH" = "main" ] && [ "$DEPLOY_ENV_LOWER" = "production" ]; then
  WEBHOOK_URL="$WEBHOOK_PROD"
elif [ "$BITBUCKET_BRANCH" = "develop" ]; then
  WEBHOOK_URL="$WEBHOOK_DEV"
elif [ "$BITBUCKET_BRANCH" = "main" ]; then
  WEBHOOK_URL="$WEBHOOK_STAGE"
elif [ "$DEPLOY_ENV_LOWER" = "production" ]; then
  WEBHOOK_URL="$WEBHOOK_PROD"
else
  WEBHOOK_URL="$WEBHOOK_DEV"  # Default to dev webhook
fi

COMMIT_SHORT="${BITBUCKET_COMMIT:0:7}"
COMMIT_MSG="$(git show -s --format=%s 2>/dev/null || echo "N/A")"
COMMIT_AUTHOR="$(git show -s --format=%an 2>/dev/null || echo "N/A")"
COMMIT_DATE="$(date -u)"
MERGED_BY="${BITBUCKET_PR_AUTHOR_DISPLAY_NAME:-N/A}"
APPROVED_BY="${BITBUCKET_PR_REVIEWERS:-N/A}"

RESULTS="$(cat pipeline_results.txt 2>/dev/null || echo 'No steps recorded')"

if echo "$RESULTS" | grep -q FAILED; then
  FINAL_STATUS="FAILED"
else
  FINAL_STATUS="SUCCESS"
fi

curl -s -X POST -H "Content-Type: application/json" "$WEBHOOK_URL" -d "{
  \"text\": \" *Pipeline Summary*

*Overall Status:* $FINAL_STATUS

*Steps Summary:*
$RESULTS

*Repository:* $BITBUCKET_REPO_FULL_NAME
*Branch:* $BITBUCKET_BRANCH
*Deployment:* ${BITBUCKET_DEPLOYMENT_ENVIRONMENT:-N/A}
*Commit:* $COMMIT_SHORT — $COMMIT_MSG
*Author:* $COMMIT_AUTHOR
*Merged By:* $MERGED_BY
*Approved By:* $APPROVED_BY
*Date:* $COMMIT_DATE
*BuildURL:* https://bitbucket.org/$BITBUCKET_REPO_FULL_NAME/pipelines/results/$BITBUCKET_BUILD_NUMBER
\"
}" || true

