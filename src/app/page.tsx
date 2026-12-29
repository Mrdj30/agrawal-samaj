import { getServerSession } from "@/lib/auth/serverAuth";
import { HomeView } from "@/components/home/HomeView";

export default async function HomePage() {
  const session = await getServerSession();
  const isApproved = session?.user.status === "approved";

  return <HomeView initialApproved={isApproved} />;
}
