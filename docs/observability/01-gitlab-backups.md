# Observability Deep Dive, pilot: GitLab's silent backups (31 Jan 2017) → dead man's switch

Status (25 Dec 2026): pilot rendered **without a voice-over**. The captions are the script below, word for word, on
estimated timings. When the voice-over is recorded, run it through `scripts/tube_vo/` (clean, VAD, gap rules, polish,
loudnorm -16 LUFS / -1.5 dBTP), replace `src/episodes/observability/gitlab/vo.ts` with the Whisper word timings, re-run
`scripts/observability/gitlab_score.py`, and remix the bed about 14 dB under the voice.

- Video (v2): `videos/observability-deep-dive/ObservabilityPilot-GitLab-DeadMansSwitch-v2-NoVoice-InstagramTikTok.mp4` (74.6 s, 1080x1920, -16.0 LUFS)
- Composition: `Observability-Pilot-GitLab` (`src/episodes/observability/gitlab/GitLabPilot.tsx`, shared kit `src/episodes/observability/kit.tsx`)
- Timings: `scripts/observability/gitlab_est_timing.py` (2.9 words a second, the house pace). Sound bed: `scripts/observability/gitlab_score.py`

## v2 visuals (25 Dec, after feedback)

User on v1: couldn't tell it was GitLab or about a database ("just a typeform"), not enough motion, not cinematic.
v2 keeps the script and rebuilds every shot around the real objects, with a moving camera in each:
1. GitLab.com in a browser (official logo) pulling back to an empty row of recent backups, "NO RECENT BACKUP".
2. db1.cluster.gitlab.com (primary) and db2 (secondary) as database servers with data streaming between them; the stream
   jams red at "broken"; the engineer's terminal types the wipe; the prompt shows db1; camera snaps to db1 as it drains
   (−300 GB, STOPPED). The terminal is marked as a reconstruction: the exact command wasn't published (the path is the
   Omnibus default data directory).
3. A dive into the S3 bucket, "Objects (0)", EMPTY.
4. cron → pg_dump 9.2 → PostgreSQL 9.6: each run shatters at the version check, the log shows pg_dump's
   "aborting because of server version mismatch", warning emails bounce off the mail server, REJECTED.
5. A timeline of the evening with the ~17:20 snapshot flash and the ~23:30 deletion, the lost window shaded; the 18 h
   restore (staging copy → production, ~60 Mbps disks, source A); ~5,000 projects / ~5,000 comments / ~700 new accounts.
6. Backup job checks in with Prometheus; nightly runs scroll past; two go silent; "49 h ago"; a phone gets paged
   (example rule, labelled).
7. "last success" counter with a 48 h page threshold; end card with logos and disclaimer.
v2 polish (28 Dec): every shot re-framed to fill the stage (camera centred on the middle of the frame, harder
push-ins); the pg_dump scene rebuilt as a vertical flow for 9:16 (cron → pg_dump → PostgreSQL down the left, failed runs,
log and mail server on the right, shards on each crash); bigger restore numbers and end-card logos; captions raised;
the series line shown only over the opening; the wrong-host beat keeps the whole command in frame.
Whip transitions with motion blur between shots, drifting grid and dust for parallax, captions moved to a lower band.
Logos: GitLab from about.gitlab.com/press/press-kit (public/brand/gitlab-*.svg), Prometheus from prometheus.io
(public/brand/prometheus-logo.svg), unaltered.

## Script (v7, li-human PASS)

li-human (humanize.py, then detect.py; rhythm and voice rewritten by hand over 6 rounds): **74.0 PASS**
(burstiness 72.6, specificity 64.0, slop 100, fingerprint 100, voice 66.9). These are local heuristics, not GPTZero or
similar. The version numbers (9.2, 9.6) stay on screen rather than in the voice-over, for flow.

In January 2017, GitLab lost hours of user data because its backups had been failing, and nobody knew.

Around 11:30 pm UTC on January 31st, an engineer was repairing a broken database replica. They meant to wipe the copy on the secondary server, but the command ran on the primary, and about 300 gigabytes were gone before they could stop it.

So the team reached for the latest backup in S3. It was empty.

The backup job had been using an older version of pg_dump than the database it was meant to save, so every run failed. Each failure sent a warning email. The mail server rejected them all.

GitLab's best copy was a snapshot an engineer had taken 6 hours earlier, and the site stayed down for about 18 hours while it was restored. Changes to roughly 5,000 projects were lost for good.

The fix is a dead man's switch. You don't wait for an error you might never hear. Your backup job checks in after every run, and if that check-in doesn't arrive on time, someone gets paged. You'll know before you need it.

Prometheus puts it plainly: the key metric of a batch job is the last time it succeeded.

## Fact check (read 25 Dec 2026)

Source A: GitLab, "Postmortem of database outage of January 31", 10 Feb 2017,
https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/
Source B: Prometheus docs, Instrumentation, "Batch jobs", https://prometheus.io/docs/practices/instrumentation/
Source C: Prometheus docs, Alerting, "Batch jobs", https://prometheus.io/docs/practices/alerting/

| Line / on-screen text | Source wording |
|---|---|
| backups had been failing, and nobody knew | A: "This means we were never aware of the backups failing, until it was too late." |
| around 11:30 pm UTC, repairing a broken replica | A, timeline "± 23:30 UTC"; "Trying to restore the replication process, an engineer proceeds to wipe the PostgreSQL database directory" |
| meant the secondary, ran on the primary (db1 primary, db2 secondary) | A: "errantly thinking they were doing so on the secondary. Unfortunately this process was executed on the primary instead." Hostnames db1.cluster.gitlab.com (primary), db2 (secondary). |
| about 300 gigabytes gone before they could stop it | A: "terminated the process a second or two after noticing their mistake, but at this point around 300 GB of data had already been removed." |
| latest backup in S3, empty / "0 OBJECTS" | A: "The S3 bucket was empty, and there was no recent backup to be found anywhere." |
| older pg_dump than the database; every run failed; pg_dump 9.2 ≠ PostgreSQL 9.6 | A: "the backup procedure was using pg_dump 9.2, while our database is running PostgreSQL 9.6 ... A difference in major versions results in pg_dump producing an error, terminating the backup procedure." |
| each failure sent a warning email; the mail server rejected them all | A: "notifications are enabled for any cronjobs that error, these notifications are sent by email ... resulting in them being rejected by the receiver." (DMARC) |
| snapshot taken 6 hours earlier; ~17:20 UTC flag | A: "we decided to use the LVM snapshot created 6 hours before the outage"; timeline "± 17:20 UTC: ... took an LVM snapshot of the production database" |
| down for about 18 hours | A: "Problem 1: GitLab.com was down for about 18 hours." |
| changes to roughly 5,000 projects lost for good; "CHANGES LOST 17:20 TO 00:00 UTC" | A: "we lost modifications to database data ... between 17:20 and 00:00 UTC on January 31. Our best estimate is that it affected roughly 5,000 projects, 5,000 comments and 700 new user accounts." |
| dead man's switch: page when the check-in doesn't arrive | C: "For batch jobs it makes sense to page if the batch job has not succeeded recently enough ... at least enough time for 2 full runs of the batch job." (The on-screen "silent for 48h" rule for a daily job follows this and is labelled EXAMPLE RULE.) |
| 18 h restore: staging copy to production, ~60 Mbps disks | A: "Copying the data from the staging to the production host took around 18 hours. These disks are network disks and are throttled to a really low number (around 60Mbps)" |
| "the key metric of a batch job is the last time it succeeded" | B, verbatim: "The key metric of a batch job is the last time it succeeded." |

Not claimed: how long the backups had been failing (the postmortem doesn't say), the exact command typed, or who the
engineer was. "Dead man's switch" is the common name for this alert pattern; the behaviour shown follows Source C.

## Post caption (Instagram / TikTok)

Some failures make no sound at all.

#observability #devops #sre #monitoring #postmortem #devwithnabil

Based on GitLab's public postmortem (10 Feb 2017) and the Prometheus docs. GitLab and Prometheus logos are used only to
identify them; not affiliated with or endorsed by GitLab Inc. or the Prometheus project. Scenes are illustrations; the
terminal is a reconstruction and the alert rule shown is an example.
