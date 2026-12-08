import { mapCustomerEnquiries } from "./enquiries-data.mjs";

// Keep the verified session identity as the only owner selector for this read.
export async function loadCustomerEnquiries({ authenticate, listCustomerEnquiries }) {
  const user = await authenticate();
  const rows = await listCustomerEnquiries(user.id);
  return { enquiries: mapCustomerEnquiries(rows) };
}
