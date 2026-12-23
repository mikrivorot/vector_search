# How GitHub runs CI

![Diagram of the GitHub Actions test job starting Docker databases, running the app tests, and publishing logs](ci-app-launch.svg)

CI is defined in [ci.yml](../.github/workflows/ci.yml). Each job gets a new
temporary Linux VM, checks out the code and installs dependencies.

| When                       | Jobs, in order       |
| -------------------------- | -------------------- |
| Pull request               | review → lint → test |
| Push to `main`             | lint → test          |
| Manual Scaleway deployment | lint → test          |

If a job fails, the next ones are skipped.

The test job starts both databases in Docker, then runs `npm run test:e2e` on the
VM. The databases are always stopped at the end.

## Offline code review

`npm run review` looks for likely bugs using selected
[SonarJS](https://github.com/SonarSource/SonarJS/tree/master/packages/analysis/src/jsts/rules)
rules. For example, it finds repeated conditions.

- It is static analysis, not an AI or human review.
- It does not send your code anywhere.
- A finding fails the job. Look for it in the log: there are no PR comments.

You can run the same command locally after `npm install`.

## Find results in GitHub

Open **Actions → CI**, then a run, then a job. In a pull request, use the
**Checks** tab.

If the tests fail, check these steps:

- **Test**: test and API errors.
- **Show database status and logs**: container status and the last 300 log lines
  of each database.

For more detail in any workflow, open the failed run, choose **Re-run jobs** and
tick **Enable debug logging**.

**Logs of a public repository are public.** GitHub hides its secrets, but do not
print other private values. Do not set `TF_LOG=debug` for the Scaleway workflows:
it logs API traffic.
