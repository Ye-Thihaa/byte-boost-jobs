import { supabase } from "@/integrations/supabase/client";

const NORMALIZE_EMBED_WEBHOOK =
  "https://apocalyps333.app.n8n.cloud/webhook/0bf5647c-4cb6-4cde-8c96-646eac7c1746/normalize-embed-v2";

/**
 * Fire-and-forget: tells the n8n pipeline to normalize + embed a CV or job row.
 * Does not block the UI or throw on failure — embedding can lag behind the save.
 */
export function triggerEmbed(table: "cvs" | "jobs", recordId: string) {
  fetch(NORMALIZE_EMBED_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ table, record_id: recordId }),
  }).catch((err) => {
    console.error(`triggerEmbed failed for ${table}/${recordId}:`, err);
  });
}