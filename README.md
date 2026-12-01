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

The leaderboard tabs are **All Runs**, **OpenGL**, and **Path Tracing**. In Path
Tracing, filter by renderer or backend, then select an exact workload to compare
runs or show the best result per GPU. Development captures remain visible without
a rank, and workloads with only one eligible run show no placement. The old
Workload Rankings and GPU Hierarchy URLs still work.

The **OpenGL** view mixes D3PTMark captures and [VOGONS timedemos](./_data/vogons_timedemo.csv)
in one searchable table. Each row keeps its benchmark label and original placement.
The VOGONS data comes from the pinned archive linked on the page and never enters
D3PTMark workload rankings.

All leaderboard views show the GPU, CPU, and submitter in the same order.
D3PTMark captures also have expandable system details.

Jekyll appends the build timestamp to JavaScript URLs and maps module imports
to the same revision, so newly deployed pages do not reuse old browser modules.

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
