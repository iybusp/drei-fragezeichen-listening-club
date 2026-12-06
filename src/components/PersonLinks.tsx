import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { splitNames } from "@/lib/data";

// Zeigt einen oder mehrere Namen als Links zur Personenseite.
export function PersonLinks({ names }: { names: string | null | undefined }) {
  return (
    <>
      {splitNames(names).map((name, i) => (
        <Fragment key={name}>
          {i > 0 && ", "}
          <Link
            to="/person/$name"
            params={{ name }}
            className="text-foreground hover:text-q-blue hover:underline"
          >
            {name}
          </Link>
        </Fragment>
      ))}
    </>
  );
}
