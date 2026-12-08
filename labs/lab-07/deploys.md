# Lab 7: Preview deploys and rollback

## Preview deploy

- Pull request: [#2 Show sets logged today in the history heading](https://github.com/williamxue06/wxue-systems/pull/2)
- Visible change: the history heading now ends with "· N today" (for example "5 sets · 2 days · 3 today"). It shows after signing in.
- Preview URL posted by Vercel on the pull request: https://repbook-workout-log-git-feature-sets-today-williamxue06.vercel.app
- GitHub Actions tests passed on the pull request before merging. I merged it with Squash and merge (commit `8f0ac88`).

## Production deployments

- Production site: https://repbook-workout-log.vercel.app/
- Deployment before the merge (commit `16b0168`): https://vercel.com/williamxue06/repbook-workout-log/AiUaE6NVVwY6pVF98B3P3fCFvKSp
- Deployment after the merge (commit `8f0ac88`): https://vercel.com/williamxue06/repbook-workout-log/58NUQaFaq3sWxQLYsSCxoXnVCSQK

## Rollback (completed)

- Rolled back production to the deployment from before the merge (commit `16b0168`): https://vercel.com/williamxue06/repbook-workout-log/AiUaE6NVVwY6pVF98B3P3fCFvKSp
- Result: on https://repbook-workout-log.vercel.app/ the "· N today" count disappeared from the history heading, so the live site was showing the old version.
- Promoted the latest deployment again (commit `8f0ac88`): https://vercel.com/williamxue06/repbook-workout-log/58NUQaFaq3sWxQLYsSCxoXnVCSQK
- Result: the "· N today" count returned, so the live site was back on the latest version.
