import styles from "./style.module.scss";

// Last screen of the page of a piece (PieceDetail) or of a floating piece (LearnMore):
// its details, at the bottom of the panel.
export default function PieceInfo({ piece }) {
  return (
    <div className={styles.info}>
      {(piece.size || piece.material) && (
        <div className={styles.specs}>
          {piece.size && <p>{piece.size}</p>}
          {piece.material && <p>{piece.material}</p>}
        </div>
      )}
      <p className={styles.year}>{piece.date}</p>
      <p className={styles.description}>{piece.description}</p>
    </div>
  );
}
