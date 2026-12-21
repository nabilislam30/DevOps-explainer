// Shared beats for the two single-style Terraform trailers (comic strip, 1980s manual).
// Same story and timing as the first trailer (src/episodes/terraform-trailer), one look each.
// Sources for every line of terminal output: design/terraform-series/blend/BRIEF.md and TRAILERS.md.

export const TB = {
  apply: [0, 60],
  field: [60, 150],
  destroy: [150, 270],
  lock: [270, 375],
  drift: [375, 480],
  secret: [480, 585],
  graph: [585, 690],
  providers: [690, 795],
  fork: [795, 900],
  policy: [900, 1005],
  montage: [1005, 1185],
  build: [1185, 1395],
  reveal: [1395, 1545],
  end: [1545, 1650],
} as const;
export type Beat = keyof typeof TB;
export const TRAILER_FRAMES = TB.end[1];
export const OVERLAP = 14; // each beat stays on screen this long under the next one's entrance

// Headlines, taken from the first trailer
export const HEAD: Partial<Record<Beat, string[]>> = {
  field: ["You changed", "one field."],
  destroy: ["Terraform wants to destroy", "your database."],
  lock: ["Two engineers ran apply", "at the same time."],
  drift: ["Someone changed", "prod by hand."],
  secret: ["Your passwords are", "sitting in plain text."],
  graph: ["How does Terraform know", "what to build first?"],
  providers: ["Terraform doesn't", "know what AWS is."],
  fork: ["Why did Terraform", "get forked?"],
  policy: ["Block bad infrastructure", "before it exists."],
};

// Terminal lines: [text, tone]; tone: "" plain, "dim", "red", "green", "bold"
export type Tone = "" | "dim" | "red" | "green" | "bold";
export type Line = [string, Tone?][];

export const OUT = {
  apply: [[["$ terraform apply", "bold"]], [], [["Terraform will perform the following actions:", "dim"]]] as Line[],
  plan: [
    [["$ terraform plan", "bold"]],
    [],
    [["  # aws_db_instance.orders must be replaced", "bold"]],
    [["-", "red"], ["/", ""], ["+", "green"], [' resource "aws_db_instance" "orders" {', ""]],
    [["      ~ storage_encrypted = false -> true ", ""], ["# forces replacement", "red"]],
    [["    }", ""]],
    [],
    [["Plan: 1 to add, 0 to change, ", ""], ["1 to destroy.", "red"]],
  ] as Line[],
  lock1: [[["$ terraform apply", "bold"]], [["Acquiring state lock. This may take", "green"]], [["a few moments...", "green"]]] as Line[],
  lock2: [[["$ terraform apply", "bold"]], [["Error: Error acquiring the state lock", "red"]]] as Line[],
  drift: [
    [["$ terraform plan", "bold"]],
    [],
    [["Note: Objects have changed outside of Terraform", "bold"]],
    [],
    [["  # aws_instance.web has changed", ""]],
    [['  ~ instance_type = "t3.small" -> "t3.large"', "red"]],
  ] as Line[],
  state: [
    [['"type": "aws_db_instance",', ""]],
    [['"name": "orders",', ""]],
    [['"attributes": {', ""]],
    [['  "engine": "postgres",', ""]],
    [['  "username": "admin",', ""]],
    [['  "password": "Sup3rS3cret!",', "red"]],
    [['  "port": 5432', ""]],
    [["}", ""]],
  ] as Line[],
  init: [
    [["$ terraform init", "bold"]],
    [],
    [["Initializing provider plugins...", ""]],
    [["- Finding latest version of hashicorp/aws...", "dim"]],
    [],
    [["Terraform has been successfully initialized!", "green"]],
  ] as Line[],
  policy: [
    [["$ terraform plan", "bold"]],
    [],
    [['  + resource "aws_s3_bucket_acl" "uploads" {', "green"]],
    [['      + acl = "public-read"', "red"]],
    [["    }", ""]],
  ] as Line[],
  code: [
    [["resource ", "dim"], ['"aws_vpc" "main"', "bold"], [" { … }", "dim"]],
    [["resource ", "dim"], ['"aws_subnet" "app"', "bold"], [" { … }", "dim"]],
    [["resource ", "dim"], ['"aws_instance" "web"', "bold"], [" { … }", "dim"]],
    [["resource ", "dim"], ['"aws_db_instance" "orders"', "bold"], [" { … }", "dim"]],
  ] as Line[],
};

// Montage: topic and the clip that covers it (design/terraform-series/README.md)
export const TOPICS: [string, string][] = [
  ["State", "04"],
  ["Providers", "05"],
  ["The graph", "06"],
  ["The plan", "07"],
  ["Modules", "09"],
  ["Environments", "11"],
  ["Drift", "12"],
  ["Secrets", "13"],
  ["Policy as code", "14"],
  ["CI/CD", "15"],
];
export const TOPIC_LEN = 18;

export const PROVIDERS = ["AWS", "Azure", "Google Cloud", "GitHub", "Cloudflare"];

export const DISCLAIMER = "Terraform and the Terraform logo are trademarks of HashiCorp. Not affiliated with or endorsed by HashiCorp.";
