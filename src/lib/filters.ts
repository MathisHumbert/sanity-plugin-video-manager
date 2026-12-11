import { labels } from "../labels";
import { VIDEO_ASSET_TYPE } from "./constants";

export type Scope =
  | {
      type:
        | "all"
        | "unused"
        | "missingPoster"
        | "missingRenditions"
        | "uncategorized";
    }
  | { type: "tag"; name: string };

export type SortKey = keyof typeof labels.sorts;

export type FilterKey =
  "duration" | "orientation" | "uploaded" | "size" | "altText" | "usage";

export type ActiveFilters = Partial<Record<FilterKey, string>>;

export type QueryState = {
  scope: Scope;
  search: string;
  sort: SortKey;
  filters: ActiveFilters;
};

type FilterOption = {
  value: string;
  label: string;
  groq: (now: Date) => string;
};

type FilterDefinition = {
  key: FilterKey;
  label: string;
  options: FilterOption[];
};

const UNUSED = `count(*[references(^._id)]) == 0`;
const MB = 1_000_000;

function since(date: Date) {
  return `_createdAt >= "${date.toISOString()}"`;
}

function startOfDay(now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export const FILTERS: FilterDefinition[] = [
  {
    key: "duration",
    label: labels.filters.duration,
    options: [
      {
        value: "short",
        label: labels.filters.durationShort,
        groq: () => `duration < 30`,
      },
      {
        value: "medium",
        label: labels.filters.durationMedium,
        groq: () => `duration >= 30 && duration <= 300`,
      },
      {
        value: "long",
        label: labels.filters.durationLong,
        groq: () => `duration > 300`,
      },
    ],
  },
  {
    key: "orientation",
    label: labels.filters.orientation,
    options: [
      {
        value: "landscape",
        label: labels.filters.landscape,
        groq: () => `width > height`,
      },
      {
        value: "portrait",
        label: labels.filters.portrait,
        groq: () => `width < height`,
      },
      {
        value: "square",
        label: labels.filters.square,
        groq: () => `width == height`,
      },
    ],
  },
  {
    key: "uploaded",
    label: labels.filters.uploaded,
    options: [
      {
        value: "today",
        label: labels.filters.today,
        groq: (now) => since(startOfDay(now)),
      },
      {
        value: "last7Days",
        label: labels.filters.last7Days,
        groq: (now) =>
          since(new Date(startOfDay(now).getTime() - 6 * 24 * 60 * 60 * 1000)),
      },
      {
        value: "thisMonth",
        label: labels.filters.thisMonth,
        groq: (now) => since(new Date(now.getFullYear(), now.getMonth(), 1)),
      },
      {
        value: "thisYear",
        label: labels.filters.thisYear,
        groq: (now) => since(new Date(now.getFullYear(), 0, 1)),
      },
    ],
  },
  {
    key: "size",
    label: labels.filters.size,
    options: [
      {
        value: "small",
        label: labels.filters.small,
        groq: () => `size < ${50 * MB}`,
      },
      {
        value: "medium",
        label: labels.filters.medium,
        groq: () => `size >= ${50 * MB} && size <= ${500 * MB}`,
      },
      {
        value: "large",
        label: labels.filters.large,
        groq: () => `size > ${500 * MB}`,
      },
    ],
  },
  {
    key: "altText",
    label: labels.filters.altText,
    options: [
      {
        value: "empty",
        label: labels.filters.altEmpty,
        groq: () => `!defined(altText) || altText == ""`,
      },
      {
        value: "set",
        label: labels.filters.altSet,
        groq: () => `defined(altText) && altText != ""`,
      },
    ],
  },
  {
    key: "usage",
    label: labels.filters.usage,
    options: [
      {
        value: "used",
        label: labels.filters.used,
        groq: () => `count(*[references(^._id)]) > 0`,
      },
      { value: "unused", label: labels.filters.unused, groq: () => UNUSED },
    ],
  },
];

const SORTS: Record<SortKey, string> = {
  newest: "_createdAt desc",
  oldest: "_createdAt asc",
  nameAsc: "lower(title) asc",
  nameDesc: "lower(title) desc",
  largest: "size desc",
  smallest: "size asc",
  longest: "duration desc",
  shortest: "duration asc",
};

export const SCOPE_FILTERS = {
  all: `_type == "${VIDEO_ASSET_TYPE}"`,
  unused: UNUSED,
  missingPoster: `!defined(thumbnail.asset)`,
  missingRenditions: `!defined(renditions)`,
  uncategorized: `!defined(tags[0])`,
};

export function getScopeLabel(scope: Scope) {
  if (scope.type === "tag") return scope.name;

  return labels.scopes[scope.type];
}

export function isSameScope(a: Scope, b: Scope) {
  if (a.type === "tag" && b.type === "tag") return a.name === b.name;

  return a.type === b.type;
}

export function getFilterOption(key: FilterKey, value: string) {
  const definition = FILTERS.find((filter) => filter.key === key);
  const option = definition?.options.find((item) => item.value === value);

  if (!definition || !option) return undefined;

  return { definition, option };
}

export function toSearchTerm(search: string) {
  const words = search.trim().split(/\s+/).filter(Boolean);

  return words.map((word) => `${word}*`);
}

export function buildVideoQuery(state: QueryState, now = new Date()) {
  const conditions = [SCOPE_FILTERS.all];
  const params: Record<string, unknown> = {};

  if (state.scope.type === "tag") {
    conditions.push(`$tag in tags`);
    params.tag = state.scope.name;
  } else if (state.scope.type !== "all") {
    conditions.push(SCOPE_FILTERS[state.scope.type]);
  }

  for (const [key, value] of Object.entries(state.filters)) {
    const match = value ? getFilterOption(key as FilterKey, value) : undefined;

    if (match) {
      conditions.push(match.option.groq(now));
    }
  }

  const terms = toSearchTerm(state.search);

  if (terms.length > 0) {
    conditions.push(
      `[title, filename, altText, description, array::join(coalesce(tags, []), " ")] match $search`,
    );
    params.search = terms;
  }

  return {
    filter: conditions.map((condition) => `(${condition})`).join(" && "),
    order: `${SORTS[state.sort]}, _id asc`,
    params,
  };
}

export function countTags(tags: string[]) {
  const counts = new Map<string, number>();

  for (const tag of tags) {
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }

  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
