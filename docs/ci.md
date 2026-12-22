# How GitHub runs CI

![Diagram of the GitHub Actions test job starting Docker databases, running the app tests, and publishing logs](ci-app-launch.svg)

GitHub Actions reads [the workflow](../.github/workflows/ci.yml) and starts a
temporary `ubuntu-latest` VM for each job. Each job checks out the repository and
installs its Node.js dependencies; commands do not run inside GitHub's web service.

For pull requests, the **review**, **lint**, and **test** jobs run in that order
using `needs`; a failure skips dependent jobs. On pushes to `main`, review is
skipped and lint runs before test. Each job has its own runner, so it repeats
the checkout, Node.js setup, and dependency installation.

In the test job, Docker Compose pulls and starts the MongoDB and Cassandra containers.
Then `npm run test:e2e` runs on the VM and connects to them via `localhost`.
MongoDB tests import `src/api/app` and listen on an available port; Cassandra
tests spawn `node scripts/server.js` on port 3101. The workflow stops the
containers even if an earlier test-job step fails, and GitHub discards the VM
when the job finishes.

## Offline code review

On pull requests, before starting the databases, CI runs `npm run review`. This uses selected
[SonarJS](https://github.com/SonarSource/SonarJS/tree/master/packages/analysis/src/jsts/rules)
ESLint rules to detect potential bugs, such as identical conditions and repeated
collection writes. It analyzes the checked-out JavaScript locally, without sending
source code to a review service; installing dependencies still requires access
to the npm registry. A finding fails the job and appears in its logs. Run the
same command locally after `npm install`. This is static analysis, not an AI
or human review, and it does not create pull request review comments.

## Find results in GitHub

Open the repository's **Actions** tab, choose **CI**, then open the run and a
job to see its step results and logs. A pull request also links to the run in its
**Checks** tab.
