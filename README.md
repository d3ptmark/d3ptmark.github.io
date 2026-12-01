# Doom 3 / Path Traced benchmark site

Static Jekyll site at **https://d3ptmark.github.io/**.

## Deployment

Host the repository at **d3ptmark/d3ptmark.github.io** and select
**Settings > Pages > Source > GitHub Actions**. No custom domain is needed.

Push to the website's `main` branch, or manually run
**Actions > Build benchmark site**.

Actions publishes a submission only if the issue has `benchmark-approved` and its
body matches [the recorded digest](./scripts/submission-approvals.json). To approve
a run, use `npm run approval -- <issue-number>`, review the printed body and its
linked archive, settings and preview, then commit the printed entry to the
manifest and apply the label. The command does not change GitHub or the manifest.
An edit to the issue body requires reapproval; removing the label delists the run
on the next refresh. GitHub Actions refreshes every six hours. Generated reports
are not committed.

The community results have three views: **All Runs** includes every approved
submission, **Workload Rankings** ranks each eligible run by captured FPS within
its exact workload, and **GPU Hierarchy** keeps the fastest eligible run per
reported GPU model within each workload. Development runs remain visible in All
Runs without a rank.

The **OpenGL** view also has a separately attributed VOGONS archive. The
[historical data](./_data/vogons_timedemo.csv) transcribes the stock and
overclocked period-correct tables, including alternates, from the pinned
archive linked on the page. These timedemo results never enter D3PTMark
workload rankings.

## Configuration

Edit [_config.yml](./_config.yml) for the site URL, engine repository and branch,
submission repository (`owner/repo`) and donation link.

## Local preview

Requires Ruby 3.3+, Bundler, and Node 22+.

```sh
bundle install
npm run sync
bundle exec jekyll serve --host 127.0.0.1
```

Open <http://127.0.0.1:4000>. Skip `npm run sync` for an empty leaderboard.
Tests and scripts are excluded from the published site.
