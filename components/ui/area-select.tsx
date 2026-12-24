"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select } from "radix-ui";
import { controlClass, menuClass, optionClass } from "./control-styles";

const ALL = "all";

interface AreaSelectProps {
  areas: string[];
  /** null means every area. */
  value: string | null;
  onChange: (area: string | null) => void;
}

export function AreaSelect({ areas, value, onChange }: AreaSelectProps) {
  return (
    <Select.Root value={value ?? ALL} onValueChange={(next) => onChange(next === ALL ? null : next)}>
      <Select.Trigger aria-label="Area" className={controlClass}>
        <Select.Value />
        <Select.Icon><ChevronDown size={16} aria-hidden="true" /></Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content position="popper" sideOffset={4} className={menuClass}>
          <Select.Viewport>
            {[ALL, ...areas].map((area) => (
              <Select.Item key={area} value={area} className={optionClass}>
                <Select.ItemText>{area === ALL ? "All areas" : area}</Select.ItemText>
                <Select.ItemIndicator className="ml-auto"><Check size={16} aria-hidden="true" /></Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
