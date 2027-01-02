# Terraform Deep Dive, Clip 3: How to read HCL (2 Jan 2027)

Status: animated and rendered with estimated timing, waiting for Nabil's OK and voice-over. Posts Friday 8 January 2027.
Composition: `Terraform03-ReadAnyFile-InstagramTikTok`, 1:34. Code: `src/episodes/terraform-series/clip03/` (`Show.tsx` and `props.tsx` are shared by every clip from 2 on).
Music: `scripts/tf_series/lesson_score.py 3`. 9:16, 30 fps, captions word for word, Instagram and TikTok only.

li-human (humanize.py, then detect.py): 73.0 PASS (burstiness 60.5, specificity 67.2, slop 100, fingerprint 100, voice 79.1). humanize.py wanted to close the space in "every .tf file"; kept, because that is how it is written. These are local heuristics, not GPTZero or similar.

## Script

If you can fill in a form, you can read Terraform.

The language is called HCL, short for HashiCorp Configuration Language. Every file is made of blocks, and they all have the same shape.

The first word tells you what kind of block it is. This one's a resource, which is something you want built.

Next comes the type. Here, aws_instance means a virtual server on AWS.

Then it gets a nickname. He's called his web, so the rest of the code can point to it.

Everything between the curly brackets is a setting, with its name on the left and your answer on the right. He's picked a t3.micro, a small server with 2 virtual CPUs and 1 GB of memory.

Text goes in quotes. Numbers don't, and neither do true and false.

There are 4 more blocks you'll keep seeing. The provider block says which cloud you're using.

A data block looks up something that already exists, a variable is a blank you fill in later, and an output shows you the answer at the end.

Say the live site needs 8 GB and the test site only needs 1. He swaps the size for var.size, and the same file covers both.

You can split your code into 2 files or 20. Terraform reads every .tf file in the folder as if it were one.

Miss a quote on line 3, and terraform validate points straight at it.

So pick a block, name it, and fill in the settings. That's how you read almost any Terraform file.

Next time, what terraform init is really downloading.

## Scenes

| Time | Title on screen | Picture |
|---|---|---|
| 0:00 | Read any Terraform file | He pushes in an order form. It flips over and the back is main.tf. |
| 0:03 | Made of blocks | HCL spells itself out, then 3 blocks of the same shape stack up. |
| 0:12 | The block type | resource, and an outline of something to build. |
| 0:19 | The resource type | aws_instance, and the outline becomes a server. |
| 0:24 | The name you pick | He gives it the name web. |
| 0:30 | Name = answer | instance_type on the left, t3.micro on the right, 2 vCPUs and 1 GB. |
| 0:42 | When to use quotes | Quote marks clamp onto text. 20, true and false go without. |
| 0:47 | Same shape, new job | provider, data, variable and output light up in turn. |
| 1:01 | One file, two sizes | A big live server and a small test one share the file through var.size. |
| 1:10 | Split it up freely | 2 files become 20, then all go into 1 folder. |
| 1:17 | Spot the mistake | A quote mark falls off line 3 and terraform validate finds it. |
| 1:21 | Block, name, settings | The 3 steps, then the finished server. |
| 1:28 | End card | Next clip: terraform init. |

## Sources (checked 2 Jan 2027)

- Blocks, labels and arguments (type first, then the two labels of a resource): https://developer.hashicorp.com/terraform/language/syntax/configuration
- Strings in double quotes; numbers and true/false without: https://developer.hashicorp.com/terraform/language/expressions/types
- Data sources only read, they never create: https://developer.hashicorp.com/terraform/language/data-sources
- Output values are shown after an apply: https://developer.hashicorp.com/terraform/language/values/outputs
- Every .tf file in the folder is treated as one document (sub-folders are separate): https://developer.hashicorp.com/terraform/language/files
- t3.micro has 2 vCPUs and 1 GiB, t3.large has 8 GiB: https://docs.aws.amazon.com/ec2/latest/instancetypes/gp.html
- Missing quote: ran `terraform validate` on v1.14.3. It prints `Error: Invalid multi-line string` and `on main.tf line 3`.
- HCL = HashiCorp Configuration Language: https://github.com/hashicorp/hcl
- Simplified on screen: GB for GiB, and the `data` and `output` cards are shortened.

Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or endorsed by HashiCorp or AWS (shown on the end card).

## Voice-over

One read. "aws_instance" is said "A W S instance", ".tf" is "dot T F", "var.size" is "var dot size", "t3.micro" is "T 3 micro". The captions keep the written form.

## Post caption

You can already read this.

#terraform #devops #aws #cloud #infrastructureascode

Terraform is a trademark of HashiCorp. Not affiliated with or endorsed by HashiCorp or AWS.
