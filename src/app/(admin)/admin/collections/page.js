import { redirect } from "next/navigation";

export default function AdminCollectionsRedirectPage() {
  redirect("/admin/categories");
}
