# Terraform Deep Dive, opening: how he ends up in the manual (2 Jan 2027)

Status: joined to clip 1 as one video (Nabil, 2 Jan 2027: "combine the two"), waiting for Nabil's OK and voice-over.
It is the first 30.4 s of `Terraform01-WhyIaC-InstagramTikTok`. Code: `src/episodes/terraform-series/opening/`, joined in
`Episode01.tsx`. Music: `scripts/tf_series/opening_score.py`, which rings on for 1.2 s under clip 1. Character:
`Adam/Documentation/CharacterGuide.md`.

li-human: 81.2 PASS (burstiness 84.9, specificity 91.9, slop 100, fingerprint 100, voice 69.3). These are local heuristics,
not GPTZero or similar.

## Script

In 9 seconds, this engineer deletes his company's website.

He doesn't know that yet.

He does now.

So he touches nothing.

Too late.

He never read the Terraform manual. Now he's in it.

There are 16 worlds in here, and he only gets home by learning how each one works.

If you scroll, he's stuck here.

## Scenes

| Time | Picture |
|---|---|
| 0:00 | Night office. `terraform destroy` waits on prod with "yes" already typed. A countdown runs from 9. |
| 0:04 | He types on, then notices the caption, reads it and looks at the viewer. |
| 0:07 | Hands up, he rolls away from the desk. The bump tips the unread Terraform manual. |
| 0:09 | The manual lands on ENTER at zero. Destroy complete, 9 destroyed. |
| 0:11 | The manual opens, light pours out, and it pulls him in with his chair. |
| 0:16 | He falls through its pages. |
| 0:19 | The 16 worlds, with a door marked HOME at the far end. |
| 0:23 | He lands on his face in World 1, gets up and knocks on the phone screen from inside. |
| 0:26 | Title: Terraform Deep Dive, World 1. He turns, walks up to the console and points at the first button. The last frame is clip 1's first, so there is no cut. |

## Facts and sources (read 2 Jan 2027)

- `terraform destroy` asks "Do you really want to destroy all resources?" and accepts only "yes": hashicorp/terraform,
  internal/backend/local/backend_apply.go
- "Destroy complete! Resources: 9 destroyed." is Terraform's own closing line: hashicorp/terraform,
  internal/command/views/apply.go
- Illustrative: the office, the website and its 9 resources. The screen text is shortened. Terraform has online
  documentation; the printed manual is a prop.
- 16 worlds means the 16 clips planned for the series.

Trademark line, on clip 1's end card: Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or
endorsed by HashiCorp or AWS.

## Adding the voice-over

Timings are estimates. Clean the recording with `scripts/tube_vo/`, write its Whisper word timings to
`opening/words.json`, then rerun the score script. The countdown must still reach zero at 9 seconds.
