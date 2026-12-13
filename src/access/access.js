import { cloud } from "../cloud.js";

export const REQUEST_ACCESS = "mailto:suhaibcoorg5@gmail.com?subject=Request%20LeadCRM%20access";
export const RENEW_ACCESS = "mailto:suhaibcoorg5@gmail.com?subject=Renew%20LeadCRM%20access";

export function accessDate(value) {
  if (!value || !Number.isFinite(Date.parse(value))) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export async function accessRpc(command, params) {
  const { data, error } = await cloud.rpc(command, params);
  if (error) throw error;
  return data;
}
