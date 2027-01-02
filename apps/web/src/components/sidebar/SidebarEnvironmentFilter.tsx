import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { EnvironmentMachineKind } from "@t3tools/contracts/environment";
import { part, plural, useGT } from "gt-react";
import { ServerIcon } from "lucide-react";

import { EnvironmentMachineIcon } from "../EnvironmentMachineIcon";
import { Checkbox } from "../ui/checkbox";
import { Popover, PopoverPopup, PopoverTrigger } from "../ui/popover";
import { SidebarHeaderIconButton } from "./SidebarThreadHeader";

/** The sidebar's environment filter button. Renders nothing when there is nothing to choose. */
export function SidebarEnvironmentFilter(props: {
  readonly environments: readonly {
    readonly environmentId: EnvironmentId;
    readonly label: string;
  }[];
  readonly excludedEnvironmentIds: ReadonlySet<EnvironmentId>;
  readonly machineByEnvironmentId: ReadonlyMap<EnvironmentId, EnvironmentMachineKind>;
  readonly primaryEnvironmentId: EnvironmentId | null;
  readonly onChange: (excludedIds: ReadonlySet<EnvironmentId>) => void;
}) {
  const gt = useGT();
  const selected = props.environments.filter(
    (environment) => !props.excludedEnvironmentIds.has(environment.environmentId),
  );
  const selectedCount = selected.length;
  const allSelected = selectedCount === props.environments.length;
  if (props.environments.length <= 1 && allSelected) return null;
  const label = allSelected
    ? gt`All environments`
    : selectedCount === 0
      ? gt`No environments`
      : selectedCount === 1
        ? selected[0]!.label
        : gt`${plural(
            { count: selectedCount },
            {
              one: part`${{ count: selectedCount }} environments`,
              other: part`${{ count: selectedCount }} environments`,
            },
          )}`;

  return (
    <Popover>
      <PopoverTrigger
        render={
          <SidebarHeaderIconButton
            label={gt`Filter environments`}
            tooltip={label}
            className="w-6"
          />
        }
      >
        <ServerIcon className="size-4" />
        {allSelected ? null : (
          <span
            aria-hidden
            className="absolute top-1 right-0.5 size-1.5 rounded-full bg-warning ring-2 ring-sidebar"
          />
        )}
      </PopoverTrigger>
      <PopoverPopup
        align="end"
        padding="none"
        width="sm"
        finalFocus={(closeType) => closeType === "keyboard"}
      >
        <div
          role="group"
          aria-label={gt`Filter environments`}
          className="max-h-[min(20rem,var(--available-height))] overflow-y-auto p-1"
        >
          <label className="flex min-h-8 cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-base hover:bg-accent sm:min-h-7 sm:text-sm">
            <Checkbox
              checked={allSelected}
              indeterminate={!allSelected && selectedCount > 0}
              onCheckedChange={(checked) =>
                props.onChange(
                  checked
                    ? new Set()
                    : new Set([
                        ...props.excludedEnvironmentIds,
                        ...props.environments.map((environment) => environment.environmentId),
                      ]),
                )
              }
            />
            <span>{gt`All environments`}</span>
          </label>
          {props.environments.map((environment) => (
            <label
              key={environment.environmentId}
              className="flex min-h-8 cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-base hover:bg-accent sm:min-h-7 sm:text-sm"
            >
              <Checkbox
                checked={!props.excludedEnvironmentIds.has(environment.environmentId)}
                onCheckedChange={(checked) => {
                  const next = new Set(props.excludedEnvironmentIds);
                  if (checked) next.delete(environment.environmentId);
                  else next.add(environment.environmentId);
                  props.onChange(next);
                }}
              />
              <EnvironmentMachineIcon
                aria-hidden
                kind={props.machineByEnvironmentId.get(environment.environmentId) ?? "server"}
                className="size-3.5 shrink-0 text-muted-foreground"
              />
              <span dir="auto" className="min-w-0 flex-1 truncate">
                {environment.label}
              </span>
              {environment.environmentId === props.primaryEnvironmentId ? (
                <span className="text-xs text-muted-foreground">{gt`This machine`}</span>
              ) : null}
            </label>
          ))}
        </div>
      </PopoverPopup>
    </Popover>
  );
}
