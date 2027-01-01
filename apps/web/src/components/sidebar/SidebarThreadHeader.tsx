import { useGT } from "gt-react";
import {
  ChevronsDownUpIcon,
  ChevronsUpDownIcon,
  SearchIcon,
  SquarePenIcon,
  XIcon,
} from "lucide-react";
import {
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { useStore } from "zustand";

import { cn } from "~/lib/utils";
import type { SidebarStatusFilter } from "../Sidebar.logic";
import { Button } from "../ui/button";
import { SidebarInput, SidebarMenuButton } from "../ui/sidebar";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { textDirection } from "~/textDirection";
import { TopStatusIcon } from "./SidebarThreadRow";
import {
  activeSearchResultIndex,
  searchResultElementId,
  type SearchHighlight,
} from "./SidebarSearchResults";

export interface SidebarThreadHeaderProps {
  hasProjects: boolean;
  projectScope: ReactNode;
  environmentFilter: ReactNode;
  /** The status buttons to show, in order. */
  statuses: readonly SidebarStatusFilter[];
  activeStatus: SidebarStatusFilter | null;
  onToggleStatus: (status: SidebarStatusFilter) => void;
  /** Null when the list shows no thread groups. */
  groups: { expanded: boolean; disabled: boolean; onToggle: () => void } | null;
  /** The search box takes the filters' room. */
  searchExpanded: boolean;
  onNewThread: (event: ReactMouseEvent) => void;
  newThreadDisabled: boolean;
  newThreadShortcutLabel: string | null | undefined;
  newThreadInProjectShortcutLabel: string | null | undefined;
  showNewThreadInProjectHint: boolean;
  searchInputRef: RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onSearchFocus: () => void;
  onSearchKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => void;
  isSearching: boolean;
  searchResultKeys: ReadonlyArray<string>;
  searchHighlight: SearchHighlight;
  onClearSearch: () => void;
  onCloseSearch: () => void;
}

/** Keeps focus where it is on a click, so a later key press does not mark the clicked button. */
const keepFocus = (event: ReactMouseEvent) => event.preventDefault();

export function SidebarThreadHeader({
  hasProjects,
  projectScope,
  environmentFilter,
  statuses,
  activeStatus,
  onToggleStatus,
  groups,
  searchExpanded,
  onNewThread,
  newThreadDisabled,
  newThreadShortcutLabel,
  newThreadInProjectShortcutLabel,
  showNewThreadInProjectHint,
  searchInputRef,
  searchQuery,
  onSearchQueryChange,
  onSearchFocus,
  onSearchKeyDown,
  isSearching,
  searchResultKeys,
  searchHighlight,
  onClearSearch,
  onCloseSearch,
}: SidebarThreadHeaderProps) {
  const gt = useGT();
  const newThreadLabel = newThreadShortcutLabel
    ? gt`New thread (${{ shortcut: newThreadShortcutLabel }})`
    : gt`New thread`;

  return (
    <div className="isolate flex items-center">
      <div
        className="flex h-8 min-w-7 flex-1 cursor-text items-center gap-2 overflow-hidden rounded-md px-1.5 py-1.5 text-sm font-medium text-sidebar-muted-foreground hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-within:bg-sidebar-row-hover focus-within:text-sidebar-foreground focus-within:ring-1 focus-within:ring-inset focus-within:ring-ring/70"
        onPointerDown={(event) => {
          if (event.target instanceof Element && event.target.closest("input, button")) return;
          event.preventDefault();
          searchInputRef.current?.focus();
        }}
      >
        <SearchIcon className="size-4 shrink-0 text-(--sidebar-icon-color)" />
        <SidebarSearchInput
          inputRef={searchInputRef}
          query={searchQuery}
          onQueryChange={onSearchQueryChange}
          onFocus={onSearchFocus}
          onKeyDown={onSearchKeyDown}
          isSearching={isSearching}
          showPlaceholder={searchExpanded}
          resultKeys={searchResultKeys}
          highlight={searchHighlight}
        />
        {searchExpanded ? (
          <Button
            type="button"
            size="icon-micro"
            variant="ghost-muted"
            className="shrink-0"
            aria-label={isSearching ? gt`Clear thread search` : gt`Close thread search`}
            onMouseDown={keepFocus}
            onClick={() => {
              if (!isSearching) {
                onCloseSearch();
                return;
              }
              onClearSearch();
              searchInputRef.current?.focus();
            }}
          >
            <XIcon className="size-3" />
          </Button>
        ) : null}
      </div>
      <SidebarStatusFilters
        statuses={searchExpanded ? statuses.filter((status) => status === activeStatus) : statuses}
        activeStatus={activeStatus}
        onToggle={onToggleStatus}
      />
      <div className="flex shrink-0 items-center">
        {/* Hidden rather than unmounted, so an open filter menu keeps its anchor. */}
        <div className={searchExpanded ? "hidden" : "contents"}>
          {hasProjects ? projectScope : null}
          {hasProjects ? environmentFilter : null}
          {groups ? (
            <SidebarHeaderIconButton
              label={groups.expanded ? gt`Collapse all groups` : gt`Expand all groups`}
              className="w-[1.125rem]"
              disabled={groups.disabled}
              onMouseDown={keepFocus}
              onClick={groups.onToggle}
            >
              {groups.expanded ? <ChevronsDownUpIcon /> : <ChevronsUpDownIcon />}
            </SidebarHeaderIconButton>
          ) : null}
        </div>
        <SidebarHeaderIconButton
          label={gt`New thread`}
          tooltip={
            showNewThreadInProjectHint ? (
              <span className="flex flex-col gap-0.5">
                <span>{newThreadLabel}</span>
                <span className="text-muted-foreground">
                  {newThreadInProjectShortcutLabel
                    ? gt`New thread in current project: Shift+click (${{ shortcut: newThreadInProjectShortcutLabel }})`
                    : gt`New thread in current project: Shift+click`}
                </span>
              </span>
            ) : (
              newThreadLabel
            )
          }
          className="w-6"
          disabled={newThreadDisabled}
          onClick={onNewThread}
        >
          <SquarePenIcon />
        </SidebarHeaderIconButton>
      </div>
    </div>
  );
}

const STATUS_FILTER_CLASS_NAMES: Record<SidebarStatusFilter, string> = {
  done: "text-success-foreground",
  input: "text-indigo-600 dark:text-indigo-300",
  failed: "text-error-foreground",
  working: "text-info-foreground",
  waiting: "text-muted-foreground",
};

function SidebarStatusFilters(props: {
  statuses: readonly SidebarStatusFilter[];
  activeStatus: SidebarStatusFilter | null;
  onToggle: (status: SidebarStatusFilter) => void;
}) {
  const gt = useGT();
  if (props.statuses.length === 0) return null;
  const labels: Record<SidebarStatusFilter, string> = {
    done: gt`Completed`,
    input: gt({ context: "sidebar status filter: threads waiting on the user" })`Needs you`,
    failed: gt({ context: "thread status" })`Failed`,
    working: gt({ context: "thread status" })`Working`,
    waiting: gt({ context: "thread status" })`Waiting`,
  };
  return (
    // Buttons that do not fit wrap out of sight, so a narrow sidebar never shows half an icon.
    <div
      role="group"
      aria-label={gt`Filter by status`}
      className="mx-0.5 flex h-7 min-w-0 flex-wrap items-center overflow-hidden"
    >
      {props.statuses.map((status) => {
        const active = status === props.activeStatus;
        return (
          <SharedTooltipTrigger
            key={status}
            label={labels[status]}
            render={
              <button
                type="button"
                aria-label={labels[status]}
                aria-pressed={active}
                onMouseDown={keepFocus}
                onClick={() => props.onToggle(status)}
                className={cn(
                  "grid h-7 w-[1.375rem] shrink-0 cursor-pointer place-items-center rounded-md outline-none",
                  STATUS_FILTER_CLASS_NAMES[status],
                  active
                    ? "bg-current/20 focus-visible:bg-current/30"
                    : "hover:bg-sidebar-row-hover focus-visible:bg-sidebar-row-hover",
                )}
              />
            }
          >
            <TopStatusIcon icon={status} className="size-4" />
          </SharedTooltipTrigger>
        );
      })}
    </div>
  );
}

/** The part of the header that follows the highlighted result. */
function SidebarSearchInput({
  inputRef,
  ...props
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (value: string) => void;
  onFocus: () => void;
  onKeyDown: (event: ReactKeyboardEvent<HTMLInputElement>) => void;
  isSearching: boolean;
  showPlaceholder: boolean;
  resultKeys: ReadonlyArray<string>;
  highlight: SearchHighlight;
}) {
  const gt = useGT();
  const activeIndex = useStore(props.highlight, ({ key }) =>
    activeSearchResultIndex(props.resultKeys, key, !props.isSearching),
  );
  const resultsVisible = props.resultKeys.length > 0;
  return (
    // Native search inputs clear on Escape even during IME composition.
    <SidebarInput
      ref={inputRef}
      nativeInput
      type="text"
      enterKeyHint="search"
      dir={textDirection(props.query) ?? "auto"}
      value={props.query}
      onChange={(event) => props.onQueryChange(event.currentTarget.value)}
      onFocus={props.onFocus}
      onKeyDown={props.onKeyDown}
      placeholder={
        props.showPlaceholder ? gt({ context: "search field placeholder" })`Search` : undefined
      }
      aria-label={gt`Search threads`}
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={resultsVisible}
      aria-controls={resultsVisible ? "sidebar-thread-search-results" : undefined}
      aria-activedescendant={
        resultsVisible && activeIndex >= 0 ? searchResultElementId(activeIndex) : undefined
      }
      className="min-w-0 flex-1"
    />
  );
}

export function SidebarHeaderIconButton({
  label,
  tooltip = label,
  className,
  children,
  ...rest
}: {
  label: string;
  tooltip?: ReactNode;
  className?: string | undefined;
  children?: ReactNode;
} & Omit<
  ComponentProps<typeof SidebarMenuButton>,
  "children" | "className" | "tooltip" | "isActive" | "aria-label"
>) {
  return (
    <SharedTooltipTrigger
      render={
        <SidebarMenuButton
          size="icon"
          variant="toolbar"
          type="button"
          aria-label={label}
          {...rest}
          className={cn("relative size-7 shrink-0 not-pointer-fine:overflow-visible", className)}
        />
      }
      label={tooltip}
    >
      {children}
      <span
        aria-hidden
        className="absolute left-1/2 top-1/2 -z-10 size-[max(100%,3rem)] -translate-1/2 pointer-fine:hidden"
      />
    </SharedTooltipTrigger>
  );
}
