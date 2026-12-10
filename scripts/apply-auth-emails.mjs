import { readFileSync } from "node:fs";

const projectRef = "pzmiltvkjoptuolhegri";
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!token) {
  console.error("需要 SUPABASE_ACCESS_TOKEN 才能保存到 Supabase。到 https://supabase.com/dashboard/account/tokens 生成。");
  process.exit(1);
}

const read = (name) => readFileSync(new URL(`../supabase/templates/${name}.html`, import.meta.url), "utf8");
const body = {
  mailer_subjects_confirmation: "请确认邮箱 · BC 三文鱼地图",
  mailer_templates_confirmation_content: read("confirmation"),
  mailer_subjects_recovery: "重设密码 · BC 三文鱼地图",
  mailer_templates_recovery_content: read("recovery"),
};

const response = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/config/auth`, {
  method: "PATCH",
  headers: {
    authorization: `Bearer ${token}`,
    "content-type": "application/json",
  },
  body: JSON.stringify(body),
});
const payload = await response.json().catch(() => ({}));
if (!response.ok) {
  console.error(`保存失败 ${response.status} ${payload.message ?? payload.msg ?? ""}`.trim());
  process.exit(1);
}
console.log(payload.mailer_subjects_confirmation ?? "confirmation subject saved");
console.log(payload.mailer_subjects_recovery ?? "recovery subject saved");
