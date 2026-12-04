import { revalidatePath } from "next/cache";

export function revalidatePublicProfilePaths(slug: string): void {
  revalidatePath("/");
  revalidatePath(`/students/${slug}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/llms-full.txt");
}
