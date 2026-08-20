import readline from 'node:readline/promises';
import {
  AdminDeleteUserCommand,
  CognitoIdentityProviderClient,
  ListUsersCommand
} from '@aws-sdk/client-cognito-identity-provider';
import { ENV } from '../shared/infrastructure/config/env.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildCognitoClient() {
  const clientConfig = { region: ENV.AWS_REGION };
  if (ENV.APP_ENV === 'local') {
    clientConfig.credentials = {
      accessKeyId: ENV.AWS_ACCESS_KEY_ID,
      secretAccessKey: ENV.AWS_SECRET_ACCESS_KEY
    };
  }
  return new CognitoIdentityProviderClient(clientConfig);
}

async function listAllUsers(cognitoClient) {
  const users = [];
  let paginationToken;

  do {
    const response = await cognitoClient.send(
      new ListUsersCommand({
        UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
        Limit: 60,
        PaginationToken: paginationToken
      })
    );
    users.push(...(response.Users ?? []));
    paginationToken = response.PaginationToken;
  } while (paginationToken);

  return users;
}

async function deleteAllUsers(cognitoClient, users) {
  const failed = [];
  let deleted = 0;

  for (const user of users) {
    try {
      await cognitoClient.send(
        new AdminDeleteUserCommand({
          UserPoolId: ENV.AWS_COGNITO_USER_POOL_ID,
          Username: user.Username
        })
      );
      deleted += 1;
      console.log(`Deleted ${user.Username}`);
    } catch (error) {
      failed.push({ username: user.Username, message: error.message });
      console.error(`Failed to delete ${user.Username}, ${error.message}`);
    }
    await sleep(150);
  }

  return { deleted, failed };
}

async function confirmWithUser(poolId) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log(`This will permanently delete ALL users from Cognito user pool ${poolId}, region ${ENV.AWS_REGION}.`);
  console.log('This action cannot be undone.');
  const answer = await rl.question('Type the pool ID above to confirm, anything else aborts: ');
  rl.close();
  return answer.trim() === poolId;
}

async function main() {
  if (ENV.APP_ENV !== 'local') {
    console.error(`Refusing to run, APP_ENV is "${ENV.APP_ENV}", this script only runs when APP_ENV is "local".`);
    process.exitCode = 1;
    return;
  }

  if (!ENV.AWS_COGNITO_USER_POOL_ID) {
    console.error('Missing AWS_COGNITO_USER_POOL_ID in the environment, aborting.');
    process.exitCode = 1;
    return;
  }

  const cognitoClient = buildCognitoClient();
  const users = await listAllUsers(cognitoClient);

  if (users.length === 0) {
    console.log(`No users found in pool ${ENV.AWS_COGNITO_USER_POOL_ID}, nothing to do.`);
    return;
  }

  console.log(`Found ${users.length} user(s) in pool ${ENV.AWS_COGNITO_USER_POOL_ID}.`);

  const confirmed = await confirmWithUser(ENV.AWS_COGNITO_USER_POOL_ID);
  if (!confirmed) {
    console.log('Pool ID did not match, aborting, no users were deleted.');
    return;
  }

  const { deleted, failed } = await deleteAllUsers(cognitoClient, users);

  console.log(`\nDone, deleted ${deleted}/${users.length} user(s).`);
  if (failed.length > 0) {
    console.log(`Failed to delete ${failed.length} user(s).`);
    for (const failure of failed) {
      console.log(`  - ${failure.username}, ${failure.message}`);
    }
  }
}

main().catch((error) => {
  console.error('Unexpected error while removing local Cognito users.', error);
  process.exitCode = 1;
});
