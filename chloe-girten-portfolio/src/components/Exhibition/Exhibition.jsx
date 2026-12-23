import ExhibitionCarousel from "../ExhibitionCarousel/ExhibitionCarousel";
import styles from "./style.module.scss";

export default function Exhibition({ name, year, description, images }) {
  return (
    <article className={styles.exhibitionContainer}>
      <div className={styles.infos}>
        <h2 className={styles.name}>{name}</h2>
        <p className={styles.year}>{year}</p>
        <p className={styles.description}>{description}</p>
      </div>

      <div className={styles.imageContainer}>
        <ExhibitionCarousel images={images} name={name} />
      </div>
    </article>
  );
}
