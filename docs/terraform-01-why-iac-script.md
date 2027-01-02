# Terraform Deep Dive, Clip 1: Why IaC? (draft 2, explainer, 25 Dec 2026)

Status: rendered with Adam in it (2 Jan 2027), waiting for Nabil's OK and voice-over. Draft 1 (one person's story) was replaced because it only
defined infrastructure as code after 50 seconds.
Composition: `Terraform01-WhyIaC-InstagramTikTok`, 1:46. The opening story (`docs/terraform-00-opening-script.md`) runs first and this clip
starts at 0:30.4, so add that to the times below. They are joined in `Episode01.tsx`. Code: `src/episodes/terraform-series/` (`kit.tsx` is shared by all
clips, `clip01/` is this one). Music: `scripts/tf_series/clip01_score.py`.
Look: the released trailer's 1980s computer manual world. 9:16, 30 fps, captions word for word, 75.8 s (one second of it is the pause in the delete scene).

li-human (humanize.py, then detect.py): 55.2 REVIEW (burstiness 61.5, specificity 25.7, slop 100, fingerprint 100,
voice 87.2). It was 63.7 before Adam's name came out. Specificity is low because an explainer has few names and numbers. Nothing was added to raise it: flow
comes first. These are local heuristics, not GPTZero or similar.

## Script

Your cloud was built by clicking. That's the problem.

Infrastructure as code means you describe your servers, networks and databases in a text file, and a tool builds them for you.

Say someone sets up a website by hand in the AWS console, one page at a time. Then they leave.

Now the team needs an identical copy to test on, but nobody knows every setting that was picked.

They miss port 5432 in the firewall. The new server can't reach its database.

It's like copying a house without the plans.

With Terraform, those settings live in a file called main.tf. This block is the firewall rule, and there's port 5432.

You run terraform plan, and it lists everything it's about to create.

If that looks right, you run terraform apply, and Terraform asks AWS to build it.

When you need a test site, you run the same code with its own settings, and port 5432 is already open.

Git keeps every change, so you can see who opened it, and when.

If somebody deletes the lot, you rebuild it from main.tf and restore the data from a backup.

Clicking gets you one setup. Code lets you build it again.

Next time, why running Terraform twice doesn't build everything twice.

## Scenes

| Time | Title on screen | Picture |
|---|---|---|
| 0:00 | Why IaC? | Clicks in a cloud console get faster and faster. Each one throws a window out of the screen until the computer is buried. Stamp: NO PLANS SAVED. |
| 0:03 | Infrastructure as code | main.tf types itself, then the labelled server, network, firewall and database drop into place. |
| 0:11 | Built by hand | A console screen, page after page of settings. The chair turns empty and a "Last day" calendar lands. |
| 0:18 | Now copy it | The live site, with an empty outline of the copy in front. Question marks appear on it. |
| 0:23 | One setting missed | Night. The copy's port 5432 is shut and its cable stops at the firewall. |
| 0:28 | No plans, no exact copy | A house, and a crooked copy of it. |
| 0:31 | Step 1: Put it in a file | The real firewall rule. The port lines light up and the door below opens. |
| 0:39 | Step 2: Check it first | terraform plan on the screen. |
| 0:43 | Step 3: Terraform builds it | terraform apply, and the site drops in piece by piece. |
| 0:48 | Same setup, again | Same shot as the failed copy. This time the cable connects. |
| 0:55 | A full history | Three commits. The one that opened port 5432 lights up. |
| 0:59 | A way back | A DELETE button fills the frame. One press, silence, then the site flies at the camera. It shatters, main.tf rebuilds it, and the backup brings the data back. |
| 1:05 | Clicks don't scale. Code does. | One site becomes nine. |
| 1:09 | Next clip: Declarative + idempotent | Terraform logo, follow @devwithnabil, disclaimer. |

## Adding the voice-over

Timings are estimates at the WHOOP pace (2.9 words a second), from `scripts/tf_series/est_timing.py`. Clean the
recording with `scripts/tube_vo/`, write its Whisper word timings to `clip01/words.json` in the same format, then rerun
the score script. Scenes, captions and effects all follow that file.

## Facts and sources (read 25 Dec 2026)

- Terraform defines cloud resources in human-readable files you can version, reuse and share, and creates them through
  each platform's API: https://developer.hashicorp.com/terraform/intro
- The firewall rule resource and its arguments: hashicorp/terraform-provider-aws,
  website/docs/r/vpc_security_group_ingress_rule.html.markdown
- 5432 is PostgreSQL's default port: https://www.postgresql.org/docs/current/runtime-config-connection.html
- A new AWS security group has no inbound rules, so nothing gets in until you add one:
  https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html. "Firewall" is the plain-English word for
  security group here.
- "NO PLANS SAVED" does not say clicks leave no trace. CloudTrail's event history keeps 90 days of management events:
  https://docs.aws.amazon.com/awscloudtrail/latest/userguide/view-cloudtrail-events.html
- Code brings back the setup, not the data inside the database. That is why the script mentions a backup.
- The test site needs its own state (its own folder or workspace). Same folder and state with a different .tfvars file
  would change the live site instead. Clip 11 covers this.
- Illustrative: the team names and commit dates, the console design (not AWS's) and the "9 to add" plan, which is
  shortened on screen.

Trademark line on the end card: Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or
endorsed by HashiCorp or AWS.

## Status of the files

- Current: `videos/terraform-deep-dive/Terraform01-WhyIaC-InstagramTikTok.mp4` (-16.3 LUFS, -2.3 dBFS true peak). The sound
  is raised 4.7 dB and limited at 0.63 after the render. Do the same after the next one.
- Registered in `src/Root.tsx`. Older: the Pilot and the three FunSample files, from before Adam was added.

## What Adam does (2 Jan 2027)

| Time | Action |
|---|---|
| 0:00 | Clicks through the console until the windows bury him, then pops out of the pile. |
| 0:03 | Presents the definition and points at the file as it types. |
| 0:11 | Watches the setup, then grabs his head when the chair is empty. |
| 0:18 | Puzzles over the copy, then reacts as its cable hits the shut port. |
| 0:28 | Looks over the crooked house. |
| 0:31 | Points out the firewall rule, reads the plan, approves it and cheers the build. |
| 0:48 | Watches the cable connect, then points at the commit that opened the port. |
| 0:59 | Presses DELETE, gets blown away and runs back to see the site rebuilt. |
| 1:05 | Stands with one site, then cheers among nine. |

## Fun pass (26 Dec 2026, sample only, waiting for Nabil's OK)

- No faces or eyes on anything (Nabil tried it and said no). The server only shakes when things break and hops when it
  connects. The code here already has this pass; the full pilot video is still the version without it.
- 0:27: the cable hits the shut port, springs back and flops. In the test site scene it goes straight through.
- 0:00: the pile of windows. 0:59: the big DELETE button and the pieces flying at the camera (28 Dec 2026).
- Adam is in every scene before the end card (Nabil, 2 Jan 2027, replacing the 28 Dec note to leave him out). He is never named in the
  script or captions. No other named people.
- Voice-over: leave a one-second pause after "If somebody deletes the lot". Add that pause again after
  rerunning `est_timing.py`: it moves everything from "you rebuild" on by 30 frames.
