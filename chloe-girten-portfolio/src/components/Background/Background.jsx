import FloatingImages from "./FloatingImages/FloatingImages";
import BackgroundBlur from "../BackgroundBlur/BackgroundBlur";
import { sanityFetch } from "@/sanity/live";
import { FLOATING_PIECES_QUERY } from "@/sanity/queries";
import styles from "./style.module.scss";

export default async function Background() {
  // Pieces and speed set in the studio ("Animated Background").
  const { data } = await sanityFetch({ query: FLOATING_PIECES_QUERY });
  const pieces = data?.pieces ?? [];

  return (
    <div className={styles.background}>
      {pieces.length > 0 && (
        // Keyed by the content: once it's published again, the pieces start over with the new one.
        <FloatingImages key={JSON.stringify(data)} pieces={pieces} speed={data.speed} />
      )}
      {/* In this layer, so the selected piece can be drawn above it. */}
      <BackgroundBlur />
    </div>
  );
}
