function formatDeployTime(value: string) {
  if (!value) {
    return "local development";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "unknown";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(date);
}

export function DeployInfoBar() {
  const buildTime = process.env.NEXT_PUBLIC_BUILD_TIME ?? "";
  const environment = process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development";
  const version = process.env.NEXT_PUBLIC_RELEASE_VERSION ?? "V29-RC3";
  const commitSha = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA ?? "";
  const shortSha = commitSha ? commitSha.slice(0, 7) : null;
  const deployTime = formatDeployTime(buildTime);

  return (
    <div className="h-[var(--layout-deploy-bar-height)] border-b pt-[env(safe-area-inset-top,0px)] border-weldoo-border-light bg-weldoo-indigo text-white">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-torch-12 px-torch-20 text-size-caption font-semibold tracking-[0.01em] torch-wide:px-torch-32">
        <span className="shrink-0 font-bold">{version}</span>
        <span className="truncate">Last deploy: {deployTime}</span>
        <span className="hidden shrink-0 items-center gap-torch-8 text-white/80 torch-wide:flex">
          {environment ? <span>{environment}</span> : null}
          {shortSha ? <span>{shortSha}</span> : null}
        </span>
      </div>
    </div>
  );
}
