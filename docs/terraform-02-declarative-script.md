# Terraform Deep Dive, Clip 2: Declarative and idempotent (2 Jan 2027)

Status: animated and rendered with estimated timing, waiting for Nabil's OK and voice-over. Posts Wednesday 6 January 2027.
Composition: `Terraform02-Declarative-InstagramTikTok`, 1:26. Code: `src/episodes/terraform-series/clip02/` (`Show.tsx` and `props.tsx` are shared by every clip from 2 on).
Music: `scripts/tf_series/lesson_score.py 2`. 9:16, 30 fps, captions word for word, Instagram and TikTok only.

li-human (humanize.py, then detect.py): 75.6 PASS (burstiness 58.9, specificity 93.2, slop 100, fingerprint 100, voice 81.6). These are local heuristics, not GPTZero or similar.

## Script

He asked for 3 servers, and he's about to pay for 6.

His script says create 3 servers. He runs it, and up they come.

Then the wifi drops. He can't tell if it finished, so he runs it again. Now there are 6.

That's the imperative way. A script is a list of steps, and the computer repeats them every time you ask.

Terraform is declarative. You write down what you want to end up with, which here is a count of 3.

It checks what's already running in AWS, compares that with your file, and only builds what's missing.

So he runs terraform apply and gets his 3 servers. He runs it again, and it says no changes.

The word for that is idempotent. He could run it 100 times and he'd still have 3.

If somebody deletes one by accident, the next apply spots the gap and puts it back.

It works like a sat nav. You give it a destination, and if you take a wrong turn, it finds a new route from where you are.

When he needs 5 servers, he changes the 3 to a 5. Terraform adds the other 2.

It only looks after what's in its own records, though. Build a server by hand, and Terraform won't know it's there.

A script follows your steps. Terraform gets you to the result.

Next time, how to read any Terraform file, even if you've never written code.

## Scenes

| Time | Title on screen | Picture |
|---|---|---|
| 0:00 | Asked for 3. Billed for 6. | He drops in, pleased with his 3 servers. Three more slam down on top. |
| 0:03 | Create 3 servers | A real AWS command, a RUN button, 3 servers. |
| 0:08 | Run it twice | The wifi drops, the screen says Read timeout, he presses again. 6 servers. |
| 0:14 | Imperative | A list of steps runs over and over and the pile grows. |
| 0:22 | Declarative | main.tf types itself. count = 3 lights up. |
| 0:28 | Fill the gap | A scan finds 1 server, the file wants 3, so 2 drop in. |
| 0:35 | Run it again | The same button, now APPLY. The second press says No changes. |
| 0:41 | Idempotent | 100 presses, still 3 servers. |
| 0:47 | It puts it back | He leans on a server and knocks it over. The next apply replaces it. |
| 0:52 | Pick the destination | He walks a map, takes a wrong turn and gets a new route. |
| 1:01 | Edit one number | 3 becomes 5, 2 more land. |
| 1:06 | It must know about it | The state file lists 5 servers. The one he built by hand is ignored. |
| 1:14 | Describe the result, not the steps | Steps drop away, the 3 servers stay. |
| 1:18 | End card | Next clip: Read any Terraform file. |

## Sources (checked 2 Jan 2027)

- Declarative, describes the end state: https://developer.hashicorp.com/terraform/intro and https://developer.hashicorp.com/terraform/language
- Plan reads the current state of existing remote objects, compares with the configuration and proposes changes: https://developer.hashicorp.com/terraform/cli/commands/plan
- Ran it with Terraform v1.14.3 (`count = 3`, using `terraform_data`, no cloud account): first apply `3 added`; second `No changes. Your infrastructure matches the configuration.`; after removing one from state the plan is `1 to add`; changing 3 to 5 gives `2 to add`. The wording also matches `internal/command/jsonformat/plan.go` in hashicorp/terraform.
- Objects made by hand must be imported before Terraform manages them: https://developer.hashicorp.com/terraform/language/import
- Left out for length: provisioners and external scripts can break the "run it again safely" promise, and changes made by hand to a managed server show up in the next plan.

Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or endorsed by HashiCorp or AWS (shown on the end card).

## Voice-over

One read. Short pause after "so he runs it again". Say idempotent as eye-dem-POH-tent or ID-em-POH-tent, whichever is natural.

## Post caption

Press it twice. I dare you.

#terraform #devops #aws #cloud #infrastructureascode

Terraform is a trademark of HashiCorp. Not affiliated with or endorsed by HashiCorp or AWS.
