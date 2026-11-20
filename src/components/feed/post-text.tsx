"use client";

import { useId, useState } from "react";

type PostTextProps = {
  body: string;
};

function shouldShowToggle(body: string) {
  return body.length > 220 || body.split(/\r?\n/).length > 3;
}

export function PostText({ body }: PostTextProps) {
  const textId = useId();
  const [expanded, setExpanded] = useState(false);
  const canToggle = shouldShowToggle(body);

  return (
    <div>
      <p
        id={textId}
        className="whitespace-pre-line text-size-body font-normal leading-torch-1-2 torch-mobile:leading-torch-1-2 [overflow-wrap:anywhere] text-weldoo-ink"
        style={
          canToggle && !expanded
            ? {
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 3,
                display: "-webkit-box",
                overflow: "hidden",
              }
            : undefined
        }
      >
        {body}
      </p>
      {canToggle ? (
        <button
          aria-expanded={expanded}
          aria-controls={textId}
          className="mt-torch-4 cursor-pointer border-0 bg-transparent p-0 text-size-ui font-semibold tracking-[-0.01em] text-weldoo-muted transition hover:text-weldoo-indigo"
          onClick={() => setExpanded((current) => !current)}
          type="button"
        >
          {expanded ? "Show less" : "...more"}
        </button>
      ) : null}
    </div>
  );
}
