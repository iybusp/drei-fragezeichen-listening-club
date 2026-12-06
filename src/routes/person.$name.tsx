import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { episodesQuery, personCredits } from "@/lib/data";
import { EpisodeCover } from "@/components/EpisodeCover";

export const Route = createFileRoute("/person/$name")({
  loader: async ({ context, params }) => {
    const episodes = await context.queryClient.ensureQueryData(episodesQuery());
    const count = personCredits(episodes, params.name).length;
    if (!count) throw notFound();
    return { name: params.name, count };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} – Hörboxd` },
          {
            name: "description",
            content: `${loaderData.name} war an ${loaderData.count} Die drei ??? Folgen beteiligt.`,
          },
          { property: "og:title", content: `${loaderData.name} – Hörboxd` },
          {
            property: "og:description",
            content: `Alle Die drei ??? Folgen mit ${loaderData.name}.`,
          },
        ]
      : [{ title: "Person nicht gefunden – Hörboxd" }, { name: "robots", content: "noindex" }],
  }),
  component: PersonPage,
});

function PersonPage() {
  const { name } = Route.useParams();
  const { data: episodes } = useSuspenseQuery(episodesQuery());
  const credits = personCredits(episodes, name);
  const initials = name
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .filter((c) => /\p{Lu}/u.test(c))
    .slice(0, 2)
    .join("");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <header className="flex flex-wrap items-center gap-6 border-b border-border pb-6">
        <div className="flex size-20 items-center justify-center rounded-full bg-secondary font-display text-3xl font-bold text-q-white">
          {initials || "?"}
        </div>
        <div>
          <h1 className="text-3xl font-extrabold">{name}</h1>
          <p className="mt-1 text-muted-foreground">
            An <span className="font-semibold text-q-white">{credits.length}</span>{" "}
            {credits.length === 1 ? "Folge" : "Folgen"} beteiligt
          </p>
        </div>
      </header>

      <ul className="mt-6 divide-y divide-border">
        {credits.map(({ episode, jobs }) => (
          <li key={episode.number} className="flex items-center gap-4 py-3">
            <EpisodeCover episode={episode} size={128} className="w-14 shrink-0" />
            <div className="min-w-0 flex-1">
              <Link
                to="/folge/$nummer"
                params={{ nummer: String(episode.number) }}
                className="font-semibold hover:text-q-blue hover:underline"
              >
                <span className="text-muted-foreground">{episode.number} · </span>
                {episode.title}
              </Link>
              {episode.release_date && (
                <span className="ml-2 text-xs text-muted-foreground">
                  {new Date(episode.release_date).getFullYear()}
                </span>
              )}
              <div className="mt-0.5 text-sm text-muted-foreground">{jobs.join(" · ")}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
