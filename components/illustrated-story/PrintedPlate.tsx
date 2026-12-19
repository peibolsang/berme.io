import Image, { type StaticImageData } from "next/image";
import styles from "./reader.module.css";

type PlateArt = { image: StaticImageData; portrait: StaticImageData; alt: string };

export function PrintedPlate({ art, cover, movie, portraitMovie, portraitQuery = "(max-aspect-ratio: 1/1)" }: {
  art: PlateArt;
  cover: boolean;
  movie: string;
  portraitMovie: string;
  portraitQuery?: string;
}) {
  return (
    <>
      <div className={styles.artwork}>
        <picture>
          <source media={portraitQuery} srcSet={art.portrait.src} />
          <Image
            src={art.image} alt={art.alt} fill sizes="100vw" unoptimized
            loading={cover ? "eager" : "lazy"} fetchPriority={cover ? "high" : undefined}
          />
        </picture>
      </div>
      <video
        className={styles.impression}
        data-print-film={movie} data-portrait-film={portraitMovie}
        muted playsInline loop preload="none" aria-hidden="true" tabIndex={-1}
      />
    </>
  );
}
