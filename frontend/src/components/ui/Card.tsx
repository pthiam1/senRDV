import type { ReactNode } from "react";

type Props = { title?: string; children: ReactNode };

export function Card({ title, children }: Props) {
  return (
    <section className="card">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
