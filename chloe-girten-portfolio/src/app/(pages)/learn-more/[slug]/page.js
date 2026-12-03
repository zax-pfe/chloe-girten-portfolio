import { notFound } from "next/navigation";
import PageWrapper from "@/components/PageWrapper/PageWrapper";
import LearnMore from "@/components/LearnMore/LearnMore";
import { sanityFetch } from "@/sanity/live";
import { FLOATING_PIECE_QUERY } from "@/sanity/queries";

// Learn more page of a floating piece, opened from its panel on the home page. The slug is set in
// the studio ("Animated Background"); the piece's key works too, for the ones without a slug yet.
export default async function LearnMorePage({ params }) {
  const { slug } = await params;
  const { data: piece } = await sanityFetch({ query: FLOATING_PIECE_QUERY, params: { slug } });

  if (!piece) notFound();

  return (
    <PageWrapper>
      <LearnMore piece={piece} />
    </PageWrapper>
  );
}
