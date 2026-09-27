# Video content

Videos come from one JSON object per `.json` file directly inside `videos/` on
the default branch of `peibolsang/peibolsang`. Like posts, the source uses
`GITHUB_OWNER` and `GITHUB_REPO` when overridden, and authenticates with
`GITHUB_TOKEN`. A fine-grained token needs repository Contents read access.

Each object requires `url` (an HTTPS YouTube watch URL with a `v` video ID),
`title`, `publicationDate` (`YYYY-MM-DD`), `description`, and `articleUrl` (HTTPS).
The server validates the files and sorts videos newest first. Invalid metadata
or GitHub errors fail the refresh rather than caching a partial collection.
A missing `videos/` directory is treated as an empty collection.

`getVideos` uses the `videos` cache tag and `REVALIDATE_SECONDS` (default: one
hour). Enable **Pushes** alongside the existing issue events in the repository's
webhook pointing at `/api/revalidate`, using the existing `GITHUB_WEBHOOK_SECRET`.
Signed pushes to the configured repository's default branch immediately expire
the video cache and invalidate `/videos`; other branches and repositories do not.
Without push delivery, the normal cache lifetime still refreshes the collection.

Run `npm run test:videos` for fetch, validation, ordering, and failure checks.
