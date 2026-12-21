# Terraform series: comic + 1980s manual blend (21 Dec 2026)

## What exists

- `videos/terraform-deep-dive/blend-drafts/terraform-trailer-blend-A-Camera.mp4`: camera edit. Each comic panel fills the screen, with pans, a slam and shake on the crash.
- `videos/terraform-deep-dive/blend-drafts/terraform-trailer-blend-B-Page.mp4`: page edit. The strip stays a page, its panels are revealed in place, and the third panel is held back until the payoff.
- Source: `src/episodes/terraform-blend/TerraformRefCut.tsx`, compositions `TerraformRefCut-A-Camera-InstagramTikTok` and `TerraformRefCut-B-Page-InstagramTikTok`.
- The artwork is `styles7/style5.jpg` (comic) and `styles7/style1.jpg` (manual), unchanged, cut into panels in `public/tf-blend/`. The code adds only camera moves, transitions, hand-lettered caption boxes and a legible terminal figure with real output.
- Rejected: the code-drawn version (`TerraformBlend.tsx`, frames `frame_*.png` in this folder). It did not match the reference style.

Story: comic hook (an engineer turns on encryption on Friday afternoon, and the database is destroyed), then the manual page (reading the plan: `-/+`, `# forces replacement`, `1 to destroy`), then the comic payoff ("Read the plan before you apply."), then the end card.

## Known problems in the reference art (both need the illustrator)

1. Both frames label the old tank `ORDERS-DB` and the new one `ORDERS-PROD`. That reads as a rename, and a rename does **not** force replacement in today's AWS provider. Both tanks should carry the same name (`ORDERS`).
2. In `style1`, an arrow carries the cubes (data) from the old database to the new one. A replacement does not copy data across. Remove that arrow and marker 3.
3. The terminal text in both images is approximate, AI-drawn type. The drafts lay a typeset terminal over it; the illustrator should leave screens and printouts blank so real text can be set in.
4. The comic payoff panel celebrates the new tank. It would read better as the engineer stopping the change before apply.

## Brief for an illustrator

Deliver layered files (PSD or separate PNGs with transparency) at 2x size: 2160 px wide. Separate layers let the animation move them (parallax, the wrecking ball swinging, the tank breaking).
Look: match `styles7/style5.jpg` for the comic (1950s newspaper strip: ink outlines, cross-hatching, Ben-Day halftone, worn newsprint) and `styles7/style1.jpg` for the manual (1980s computer manual: cream paper, navy line art, red-orange accents, grid floor).
Palette: newsprint cream, ink black, steel blue, brick red, navy. No yellow, gold or pink. No logos in the artwork; the Terraform mark is added in the edit.
No lettering inside the art: speech, captions and screen text are set in the edit, so they stay sharp and can be translated or corrected.

| # | File | Size (px) | Content | Layers |
|---|---|---|---|---|
| 1 | `comic_mast.png` | 2160 x 320 | Masthead band, blank title area | 1 |
| 2 | `comic_p1.png` | 2160 x 940 | Engineer at a teleprinter terminal, Friday afternoon, relaxed, typing. Blank paper on the printer | background, engineer, terminal + blank paper |
| 3 | `comic_p2.png` | 2160 x 1280 | Wrecking ball smashes a storage tank labelled `ORDERS`. Room for a sound effect | sky + crane, ball + chain, tank (cracked), debris |
| 4 | `comic_p3.png` | 2160 x 1260 | Payoff: the same engineer, Monday, calmly holding the printout with one line circled; the `ORDERS` tank stands intact behind him | background, tank, engineer |
| 5 | `manual.png` | 2160 x 3840 | Manual page: beige computer with a blank screen, cracked `ORDERS` database cylinder, arrow, a new empty cylinder (no data arrow), numbered markers 1 and 2, blank space at the top for the title | page + grid, computer, old cylinder, new cylinder, markers |

Hand-off: drop the files into `public/tf-blend/` under the names above (PNG). Swap the extensions in `ART` in `TerraformRefCut.tsx`, re-check the panel rectangles in `R`, and render.

## Facts and sources

- `storage_encrypted` and `kms_key_id` on `aws_db_instance` are `ForceNew`, so changing them makes Terraform replace the instance. `identifier` is not `ForceNew`: the provider renames in place with `NewDBInstanceIdentifier`. Source: hashicorp/terraform-provider-aws, `internal/service/rds/instance.go` (main branch, read 21 Dec 2026).
- Plan wording (`# <addr> must be replaced`, `-/+ destroy and then create replacement`, `Plan: N to add, N to change, N to destroy.`): hashicorp/terraform, `internal/command/jsonformat/plan.go`.
- `Error: Instance cannot be destroyed` / `Resource ... has lifecycle.prevent_destroy set, but the plan calls for this resource to be destroyed.`: hashicorp/terraform, `internal/terraform/node_resource_abstract_instance.go`.
- Four seasons and 16 clips: `design/terraform-series/README.md`.
