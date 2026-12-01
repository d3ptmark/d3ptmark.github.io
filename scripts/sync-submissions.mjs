import { readFile, writeFile, mkdir, readdir, unlink } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { validateSubmission, safePreviewUrl, reportId } from "../assets/js/reports.js";

export function approvalDigest(repository, issue) {
  if (!Number.isSafeInteger(issue.number) || issue.number < 1 || typeof issue.body !== "string") {
    throw new Error("Missing issue number or submission body.");
  }
  return createHash("sha256").update(JSON.stringify([repository, issue.number, issue.body])).digest("hex");
}

export function collectSubmissions(issues, repository, approvals, warn = console.warn) {
  const entries = [];
  for (const issue of issues) {
    if (issue.pull_request || !issue.labels?.some(label => label.name === "benchmark-approved")) continue;
    try {
      const digest = approvalDigest(repository, issue);
      if (approvals[`${repository}/${issue.number}`] !== digest) {
        throw new Error("Issue body does not match the recorded approval. Review it and record a new digest.");
      }
      const body = issue.body;
      const blocks = [...body.matchAll(/^```json[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gm)];
      if (blocks.length !== 1) throw new Error("Expected exactly one fenced JSON submission.");
      const report = validateSubmission(JSON.parse(blocks[0][1]));
      const author = issue.user?.login;
      if (typeof author !== "string" || !/^[A-Za-z0-9][A-Za-z0-9-]{0,38}$/.test(author)) {
        throw new Error("Invalid GitHub author.");
      }
      const attachments = body.replace(blocks[0][0], "");
      const markdownImage = attachments.match(/!\[[^\]\r\n]*\]\((https:\/\/[^\s)]+)\)/);
      const htmlImage = attachments.match(/<img\b[^>]*\bsrc="(https:\/\/[^"]+)"/i);
      const candidate = markdownImage?.[1] || htmlImage?.[1];
      const preview = safePreviewUrl(candidate);
      if (candidate && !preview) warn(`Issue #${issue.number}: preview omitted; use a public GitHub attachment URL without query parameters.`);
      entries.push({
        issue: `https://github.com/${repository}/issues/${issue.number}`,
        author, preview, report
      });
    } catch (error) {
      warn(`Issue #${issue.number}: rejected submission: ${JSON.stringify(error.message)}`);
    }
  }
  return entries.sort((a, b) => a.issue.localeCompare(b.issue, "en", { numeric: true }));
}

async function fetchIssues(repository, path, token, fetcher) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error("Invalid community_repository in _config.yml.");
  const response = await fetcher(`https://api.github.com/repos/${repository}/issues${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error(`GitHub returned ${response.status} while reading submissions.`);
  return response.json();
}

export async function fetchApproved(repository, token, fetcher = fetch) {
  const issues = [];
  for (let page = 1; page <= 20; page++) {
    const batch = await fetchIssues(repository, `?state=all&labels=benchmark-approved&per_page=100&page=${page}`, token, fetcher);
    if (!Array.isArray(batch)) throw new Error("Unexpected GitHub issues response.");
    issues.push(...batch);
    if (batch.length < 100) return issues;
  }
  throw new Error("Submission pagination exceeded 2,000 issues; increase the explicit limit before publishing.");
}

export async function writeReportFiles(entries, directory) {
  await mkdir(directory, { recursive: true });
  const filenames = new Set(), index = [];
  for (const entry of entries) {
    const name = `issue_${reportId(entry).split("/").at(-1)}.json`;
    if (filenames.has(name)) throw new Error("Duplicate report file.");
    filenames.add(name);
    const report = validateSubmission(entry.report);
    await writeFile(new URL(name, directory), JSON.stringify(report) + "\n");
    const { history, ...compact } = report;
    index.push({ ...entry, report: compact, details: `reports/${name}` });
  }
  for (const name of await readdir(directory)) {
    if (/^issue_[1-9]\d*\.json$/.test(name) && !filenames.has(name)) await unlink(new URL(name, directory));
  }
  return index;
}

async function main() {
  const config = await readFile(new URL("../_config.yml", import.meta.url), "utf8");
  const repository = config.match(/^community_repository:\s*([\w.-]+\/[\w.-]+)\s*$/m)?.[1];
  if (!repository) throw new Error("Set community_repository: owner/repo in _config.yml.");
  const args = process.argv.slice(2);
  if (args.length) {
    if (args.length !== 2 || args[0] !== "approval" || !/^[1-9]\d*$/.test(args[1])) {
      throw new Error("Usage: npm run approval -- <issue-number>");
    }
    const issue = await fetchIssues(repository, `/${args[1]}`, process.env.GH_TOKEN, fetch);
    if (issue?.pull_request || String(issue?.number) !== args[1]) throw new Error("Expected the requested submission issue.");
    const approval = { [`${repository}/${issue.number}`]: approvalDigest(repository, issue) };
    const candidate = { ...issue, labels: [{ name: "benchmark-approved" }] };
    if (!collectSubmissions([candidate], repository, approval).length) throw new Error("Invalid submission; no digest recorded.");
    console.log(issue.body);
    console.log("\nApproval manifest entry for the body above:");
    console.log(JSON.stringify(approval, null, 2));
    return;
  }
  const approvals = JSON.parse(await readFile(new URL("submission-approvals.json", import.meta.url), "utf8"));
  if (!approvals || typeof approvals !== "object" || Array.isArray(approvals) ||
      Object.entries(approvals).some(([id, digest]) => !/^[\w.-]+\/[\w.-]+\/[1-9]\d*$/.test(id) ||
        typeof digest !== "string" || !/^[a-f0-9]{64}$/.test(digest))) {
    throw new Error("Invalid submission approval manifest.");
  }
  const issues = await fetchApproved(repository, process.env.GH_TOKEN);
  const entries = await writeReportFiles(collectSubmissions(issues, repository, approvals),
    new URL("../assets/data/reports/", import.meta.url));
  const dataDir = new URL("../_data/", import.meta.url);
  await mkdir(dataDir, { recursive: true });
  await writeFile(new URL("submissions.json", dataDir), JSON.stringify(entries, null, 2) + "\n");
  console.log(`Prepared ${entries.length} reviewed submissions from ${repository}. No attachments were downloaded.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
