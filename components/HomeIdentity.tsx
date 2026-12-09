import Image from "next/image";
import Link from "next/link";
import styles from "./HomeIdentity.module.css";

const Mark = () => (
  <span className={styles.logoFrame} aria-hidden="true">
    <Image
      className={`${styles.logoImage} ${styles.logoLight}`}
      src="/pblogoblack.png"
      alt=""
      fill
      sizes="80px"
    />
    <Image
      className={`${styles.logoImage} ${styles.logoDark}`}
      src="/pblogo.png"
      alt=""
      fill
      sizes="80px"
    />
  </span>
);

export function HomeIdentity({ className = "", href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      className={`${styles.identity} ${className}`}
      href={href}
      aria-label="Pablo Bermejo, home"
    >
      <Mark />
      <span className={styles.name}>
        <span>Pablo</span>
        <span>Bermejo</span>
      </span>
    </Link>
  );
}
