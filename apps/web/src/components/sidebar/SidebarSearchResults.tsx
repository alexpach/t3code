import type { ThreadSearchSection } from "@t3tools/client-runtime/state/thread-list";
import { useGT } from "gt-react";
import { ArrowUpLeftIcon } from "lucide-react";
import { type ComponentProps, Fragment, type RefObject } from "react";
import { createStore, useStore } from "zustand";

import { cn } from "~/lib/utils";
import { textDirection } from "../../textDirection";
import { ThreadGroupIcon } from "../ProjectFavicon";
import type { SidebarSection } from "../Sidebar.logic";
import { CollapsibleSectionHeader } from "../ui/collapsible-section-header";
import { SidebarMenuButton } from "../ui/sidebar";
import { SidebarSearchResultRow } from "./SidebarThreadRow";

type RowProps = ComponentProps<typeof SidebarSearchResultRow>;

/** Kept outside React state so moving the highlight renders the results, not the whole sidebar. */
export const createSearchHighlight = () =>
  createStore(() => ({
    /** The highlighted result, by key so rows that arrive late do not move it under Enter. */
    key: null as string | null,
    isKeyboard: false,
    scrollIntoView: true,
  }));

export type SearchHighlight = ReturnType<typeof createSearchHighlight>;

/** The first thread result stands in for a missing highlight; recent searches have none. */
export const activeSearchResultIndex = (
  keys: ReadonlyArray<string>,
  key: string | null,
  isRecent: boolean,
) => {
  const index = key === null ? -1 : keys.indexOf(key);
  return isRecent ? index : Math.max(0, index);
};

export const searchResultElementId = (index: number) => `sidebar-thread-search-result-${index}`;

const scrollRecentSearchIntoView = (node: HTMLElement | null) => {
  node?.scrollIntoView({ block: "nearest" });
};

export function SidebarRecentSearches(props: {
  queries: ReadonlyArray<string>;
  highlight: SearchHighlight;
  onHighlight: (index: number) => void;
  onSelect: (query: string) => void;
}) {
  const gt = useGT();
  const activeIndex = useStore(props.highlight, ({ key }) =>
    activeSearchResultIndex(props.queries, key, true),
  );
  const isKeyboard = useStore(props.highlight, (state) => state.isKeyboard);
  return (
    <ul
      id="sidebar-thread-search-results"
      role="listbox"
      aria-label={gt`Recent searches`}
      className="flex flex-col gap-px"
    >
      {props.queries.map((query, index) => (
        <li
          key={query}
          role="presentation"
          className="group/recent-search"
          ref={index === 0 ? scrollRecentSearchIntoView : undefined}
        >
          <SidebarMenuButton
            type="button"
            role="option"
            tabIndex={-1}
            id={searchResultElementId(index)}
            aria-selected={activeIndex === index}
            isActive={activeIndex === index}
            ref={activeIndex === index && isKeyboard ? scrollRecentSearchIntoView : undefined}
            onMouseMove={() => props.onHighlight(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => props.onSelect(query)}
          >
            <span className="min-w-0 flex-1 truncate" dir={textDirection(query) ?? "auto"}>
              {query}
            </span>
            <ArrowUpLeftIcon
              aria-hidden
              className={cn(
                "size-3.5 rtl:-scale-x-100",
                activeIndex !== index && "opacity-60 group-hover/recent-search:opacity-100",
              )}
            />
          </SidebarMenuButton>
        </li>
      ))}
    </ul>
  );
}

const EMPTY_PROVIDER_ENTRIES: RowProps["providerEntryByInstanceId"] = new Map();

export function SidebarThreadSearchResults({
  listRef,
  ...props
}: {
  listRef: RefObject<HTMLUListElement | null>;
  sections: readonly ThreadSearchSection[];
  resultKeys: ReadonlyArray<string>;
  onToggleSection: (section: SidebarSection) => void;
  highlight: SearchHighlight;
  /** A highlight that left the results, which scrolls into view if it comes back. */
  lostHighlightKey: string | null;
  routeThreadKey: string | null;
  projectByKey: ReadonlyMap<string, NonNullable<RowProps["project"]>>;
  projectIconFallbacksByKey: ReadonlyMap<string, NonNullable<RowProps["projectIconFallbacks"]>>;
  projectDisplayNameByKey: ReadonlyMap<string, string>;
  environmentLabelById: ReadonlyMap<string, string>;
  environmentMachineById: ReadonlyMap<string, RowProps["environmentMachine"]>;
  providerEntriesByEnvironment: ReadonlyMap<string, RowProps["providerEntryByInstanceId"]>;
  onHighlight: RowProps["onHighlight"];
  onSelect: RowProps["onSelect"];
  onContextMenu: RowProps["onContextMenu"];
  onFileDropThreads: RowProps["onFileDropThreads"];
}) {
  const gt = useGT();
  const sectionLabels: Record<SidebarSection, string> = {
    pinned: gt({ context: "sidebar section" })`Pinned`,
    active: gt({ context: "sidebar section" })`Active`,
    working: gt({ context: "sidebar section" })`Working`,
    snoozed: gt({ context: "sidebar section" })`Snoozed`,
    settled: gt({ context: "sidebar section" })`Settled`,
  };
  const highlight = useStore(props.highlight);
  const activeIndex = activeSearchResultIndex(props.resultKeys, highlight.key, false);
  const scrollIntoView = highlight.scrollIntoView || highlight.key === props.lostHighlightKey;
  return (
    <ul
      ref={listRef}
      id="sidebar-thread-search-results"
      role="listbox"
      aria-label={gt`Thread search results`}
      className="flex flex-col gap-px"
    >
      {props.sections.map(({ section, count, threads, startIndex }) => (
        <Fragment key={section}>
          <li role="presentation" className="list-none">
            <CollapsibleSectionHeader
              {...(section === "snoozed" || section === "settled"
                ? {
                    expanded: threads.length > 0,
                    onMouseDown: (event) => event.preventDefault(),
                    onClick: () => props.onToggleSection(section),
                  }
                : {})}
              accessory={<span className="font-normal tabular-nums">{count}</span>}
            >
              {sectionLabels[section]}
            </CollapsibleSectionHeader>
          </li>
          {threads.map((thread, index) => {
            const resultIndex = startIndex + index;
            const threadKey = props.resultKeys[resultIndex]!;
            const projectKey = `${thread.environmentId}:${thread.projectId}`;
            const isHighlighted = activeIndex === resultIndex;
            const startsGroup =
              thread.group != null && threads[index - 1]?.group?.id !== thread.group.id;
            return (
              <Fragment key={threadKey}>
                {startsGroup ? (
                  <li
                    role="presentation"
                    className="flex h-8 list-none items-center gap-2 px-2.5 text-sm font-medium text-sidebar-foreground"
                  >
                    <ThreadGroupIcon icon={thread.group!.icon} className="size-4 shrink-0" />
                    <span className="min-w-0 truncate" dir={textDirection(thread.group!.name)}>
                      {thread.group!.name}
                    </span>
                  </li>
                ) : null}
                <SidebarSearchResultRow
                  isSettled={section === "settled"}
                  thread={thread}
                  project={props.projectByKey.get(projectKey) ?? null}
                  projectIconFallbacks={props.projectIconFallbacksByKey.get(projectKey)}
                  projectDisplayName={props.projectDisplayNameByKey.get(projectKey) ?? null}
                  environmentLabel={props.environmentLabelById.get(thread.environmentId) ?? null}
                  environmentMachine={
                    props.environmentMachineById.get(thread.environmentId) ?? "server"
                  }
                  providerEntryByInstanceId={
                    props.providerEntriesByEnvironment.get(thread.environmentId) ??
                    EMPTY_PROVIDER_ENTRIES
                  }
                  isHighlighted={isHighlighted}
                  isKeyboardHighlighted={isHighlighted && highlight.isKeyboard}
                  scrollIntoView={isHighlighted && scrollIntoView}
                  isRouteActive={props.routeThreadKey === threadKey}
                  resultId={searchResultElementId(resultIndex)}
                  resultIndex={resultIndex}
                  inGroup={thread.group != null}
                  onHighlight={props.onHighlight}
                  onSelect={props.onSelect}
                  onContextMenu={props.onContextMenu}
                  onFileDropThreads={props.onFileDropThreads}
                />
              </Fragment>
            );
          })}
        </Fragment>
      ))}
    </ul>
  );
}
