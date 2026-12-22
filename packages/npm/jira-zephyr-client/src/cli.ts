#!/usr/bin/env node
import { JiraClient } from './jira.js';
import { ZephyrClient } from './zephyr.js';
import { jiraConfigFromEnv, zephyrConfigFromEnv } from './factories.js';

const [, , command, ...args] = process.argv;

async function main() {
  if (command === 'issue') {
    const jira = new JiraClient(jiraConfigFromEnv());
    console.log(JSON.stringify(await jira.getIssue(args[0]), null, 2));
  } else if (command === 'search') {
    const jira = new JiraClient(jiraConfigFromEnv());
    console.log(JSON.stringify(await jira.searchJql(args.join(' ')), null, 2));
  } else if (command === 'zephyr-statuses') {
    const zephyr = new ZephyrClient(zephyrConfigFromEnv());
    console.log(JSON.stringify(await zephyr.listStatuses(), null, 2));
  } else {
    console.log('Usage: jira-zephyr issue <KEY> | jira-zephyr search <JQL> | jira-zephyr zephyr-statuses');
  }
}

main().catch(error => { console.error(error.response?.data ?? error.message ?? error); process.exitCode = 1; });
