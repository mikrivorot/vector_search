# How GitHub runs CI

![Diagram of GitHub Actions scheduling a hosted runner, starting Docker databases, running the app tests, and publishing logs](ci-app-launch.svg)

GitHub Actions reads [the workflow](../.github/workflows/ci.yml) and starts a
temporary `ubuntu-latest` VM. The job checks out the repository and runs Node.js
and Docker Compose commands on that VM; commands do not run inside GitHub's web
service.

Docker Compose pulls and starts the MongoDB and Cassandra containers on the VM.
Then `npm run test:e2e` runs on the VM and connects to them via `localhost`.
MongoDB tests import `src/api/app` and listen on an available port; Cassandra
tests spawn `node scripts/server.js` on port 3101. The workflow stops the
containers, and GitHub discards the VM when the job finishes.

## Find results in GitHub

Open the repository's **Actions** tab, choose **CI**, then open the run and its
**checks** job to see step results and logs. A pull request also links to the run
in its **Checks** tab.
