"use client";

import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  xs: "h-8 px-3 text-xs gap-1.5",
  sm: "h-9 px-3.5 text-xs gap-2",
  md: "h-10 px-3.5 text-xs sm:text-sm gap-2",
  default: "h-11 px-4 text-base sm:text-sm gap-2",
};

const SHAPE_CLASSES = {
  rounded: "rounded-xl",
  pill: "rounded-full",
};

const AUTO_SEARCH_THRESHOLD = 6;

function triggerClasses({ size, shape, isDark, active, error, className }) {
  return cn(
    "group inline-flex w-full items-center justify-between text-left font-medium transition-[border-color,background-color,box-shadow,color] duration-150 cursor-pointer select-none",
    SIZE_CLASSES[size] || SIZE_CLASSES.default,
    SHAPE_CLASSES[shape] || SHAPE_CLASSES.rounded,
    isDark
      ? "border border-white/20 bg-primary-950/60 text-white hover:border-white/35 focus:outline-none focus-visible:border-accent-400 focus-visible:ring-2 focus-visible:ring-accent-400/25 data-[state=open]:border-accent-400 data-[state=open]:ring-2 data-[state=open]:ring-accent-400/25 data-[placeholder]:text-white/45"
      : active
        ? "border border-[#0D1A3D]/35 bg-[#F2F5FB] text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.06)] hover:border-[#0D1A3D]/55 hover:bg-[#ECF0F8] focus:outline-none focus-visible:border-[#0D1A3D] focus-visible:ring-2 focus-visible:ring-[#0D1A3D]/12 data-[state=open]:border-[#0D1A3D] data-[state=open]:bg-white data-[state=open]:ring-2 data-[state=open]:ring-[#0D1A3D]/12"
        : "border border-[#DCE3EE] bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.04)] hover:border-[#9EB0C8] hover:bg-[#FCFDFE] focus:outline-none focus-visible:border-[#0D1A3D] focus-visible:ring-2 focus-visible:ring-[#0D1A3D]/10 data-[state=open]:border-[#0D1A3D] data-[state=open]:bg-white data-[state=open]:ring-2 data-[state=open]:ring-[#0D1A3D]/10 data-[placeholder]:text-[#8494AB]",
    "disabled:cursor-not-allowed disabled:border-[#E5EBF3] disabled:bg-[#F4F6FA] disabled:text-[#94A3B8] disabled:opacity-70",
    error &&
      (isDark
        ? "border-error-400 focus-visible:border-error-400 focus-visible:ring-error-400/25"
        : "border-error-500 focus-visible:border-error-500 focus-visible:ring-error-500/15"),
    className,
  );
}

function SearchableSelect({
  id,
  name,
  value,
  defaultValue,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  error,
  tone,
  size,
  shape,
  prefix,
  active,
  leftIcon: LeftIcon,
  disabled,
  required,
  align,
  popoverWidth,
  className,
  contentClassName,
  chevronClassName,
  "aria-label": ariaLabel,
  forwardedRef,
}) {
  const isDark = tone === "dark";
  const isControlled = value !== undefined;
  const [internalVal, setInternalVal] = React.useState(defaultValue ?? "");
  const currentVal = isControlled ? value : internalVal;

  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const inputRef = React.useRef(null);
  const listRef = React.useRef(null);

  const selectedOption = options.find((opt) => opt.value === currentVal) || null;

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const badgeText = Array.isArray(opt.badges)
        ? opt.badges.map((b) => b?.label || "").join(" ")
        : opt.badge || "";
      return `${opt.label || ""} ${opt.description || ""} ${badgeText} ${opt.value || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [options, query]);

  React.useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }
    const idx = filtered.findIndex((o) => o.value === currentVal);
    setActiveIndex(idx >= 0 ? idx : 0);
  }, [open, currentVal, filtered.length]); // eslint-disable-line react-hooks/exhaustive-deps

  React.useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  React.useEffect(() => {
    if (!open || !listRef.current) return;
    const itemEl = listRef.current.querySelector(`[data-idx="${activeIndex}"]`);
    itemEl?.scrollIntoView?.({ block: "nearest" });
  }, [activeIndex, open]);

  function selectOption(opt) {
    if (!opt || opt.disabled) return;
    if (!isControlled) setInternalVal(opt.value);
    onChange(opt.value);
    setOpen(false);
  }

  function handleInputKeyDown(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev <= 0 ? filtered.length - 1 : prev - 1));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filtered[activeIndex] || filtered[0];
      if (target) selectOption(target);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  }

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      {name && (
        <input
          type="hidden"
          name={name}
          value={currentVal || ""}
          required={required}
          readOnly
        />
      )}
      <PopoverPrimitive.Trigger asChild disabled={disabled}>
        <button
          ref={forwardedRef}
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-label={ariaLabel}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error && id ? `${id}-error` : undefined}
          data-placeholder={!selectedOption ? "" : undefined}
          className={triggerClasses({
            size,
            shape,
            isDark,
            active,
            error,
            className,
          })}
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            {LeftIcon && (
              <span
                className={cn(
                  "shrink-0 transition-colors",
                  isDark
                    ? "text-white/55 group-data-[state=open]:text-white/85"
                    : active
                      ? "text-[#0D1A3D]"
                      : "text-[#64748B] group-hover:text-[#0D1A3D] group-data-[state=open]:text-[#0D1A3D]",
                )}
              >
                {React.isValidElement(LeftIcon) ? (
                  LeftIcon
                ) : (
                  <LeftIcon
                    className={size === "xs" || size === "sm" ? "size-3.5" : "size-4"}
                    aria-hidden="true"
                  />
                )}
              </span>
            )}
            {prefix && (
              <span
                className={cn(
                  "shrink-0 font-normal",
                  isDark ? "text-white/55" : "text-[#64748B]",
                )}
              >
                {prefix}
              </span>
            )}
            {selectedOption?.image && (
              <img
                src={selectedOption.image}
                alt={String(selectedOption.label || "Selected option")}
                className="size-6 shrink-0 rounded-md object-cover object-[50%_20%] ring-1 ring-black/10"
              />
            )}
            <span
              className={cn(
                "truncate",
                selectedOption ? "font-semibold" : "font-normal",
                !selectedOption && (isDark ? "text-white/45" : "text-[#8494AB]"),
              )}
            >
              {selectedOption ? selectedOption.label : placeholder}
            </span>
          </span>

          <ChevronDown
            className={cn(
              "shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180",
              size === "xs" || size === "sm" ? "size-3.5" : "size-4",
              isDark
                ? "text-white/65"
                : active
                  ? "text-[#0D1A3D]"
                  : "text-[#64748B] group-hover:text-[#0D1A3D] group-data-[state=open]:text-[#0D1A3D]",
              chevronClassName,
            )}
            aria-hidden="true"
          />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
          className={cn(
            "select-popover z-[80] overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white text-[#0D1A3D] shadow-[0_18px_40px_-14px_rgba(13,26,61,0.24),0_4px_12px_-4px_rgba(13,26,61,0.08)]",
            popoverWidth === "auto"
              ? "w-auto min-w-[max(var(--radix-popover-trigger-width),230px)] max-w-[340px]"
              : "w-[var(--radix-popover-trigger-width)] min-w-[200px]",
            contentClassName,
          )}
        >
          {/* Sticky Search Input */}
          <div className="border-b border-[#EEF2F7] bg-[#FAFBFD] p-2">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-[#64748B]"
              />
              <input
                ref={inputRef}
                type="text"
                role="searchbox"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder={searchPlaceholder || "Type to filter…"}
                className="h-10 w-full rounded-lg border border-[#DCE3EE] bg-white pl-8 pr-7 text-base text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-9 sm:text-xs"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear filter"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="absolute right-1.5 top-1/2 flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#EEF2F7] hover:text-[#0D1A3D]"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          </div>

          {/* Filtered Options List */}
          <div
            ref={listRef}
            role="listbox"
            className="max-h-72 overflow-y-auto overscroll-contain p-1.5"
          >
            {filtered.length === 0 ? (
              <p className="px-3 py-5 text-center text-xs text-[#64748B]">
                No matches for &ldquo;{query.trim()}&rdquo;
              </p>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === currentVal;
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    data-idx={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectOption(opt)}
                    className={cn(
                      "relative flex w-full select-none items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-[13px] outline-none transition-colors duration-100 cursor-pointer",
                      isHighlighted && !isSelected && "bg-[#F4F7FC] text-[#0D1A3D]",
                      isSelected && "bg-[#EEF2FA] font-semibold text-[#0D1A3D]",
                      opt.disabled && "pointer-events-none opacity-45",
                    )}
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2.5">
                      {opt.image && (
                        <img
                          src={opt.image}
                          alt={String(opt.label || "Option preview")}
                          className="size-9 shrink-0 rounded-lg object-cover object-[50%_20%] ring-1 ring-black/8 shadow-2xs"
                        />
                      )}
                      {opt.dot && (
                        <span
                          aria-hidden="true"
                          className={cn("size-2 shrink-0 rounded-full", opt.dot)}
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{opt.label}</span>
                        {opt.description && (
                          <span className="mt-0.5 block truncate text-[11px] font-normal leading-snug text-[#64748B]">
                            {opt.description}
                          </span>
                        )}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {Array.isArray(opt.badges) && opt.badges.length > 0 ? (
                        opt.badges.map((b, bIdx) => (
                          <span
                            key={`${b.label}-${bIdx}`}
                            className={cn(
                              "whitespace-nowrap rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold leading-tight tabular-nums text-[#5B6C84]",
                              b.className,
                            )}
                          >
                            {b.label}
                          </span>
                        ))
                      ) : opt.badge != null ? (
                        <span
                          className={cn(
                            "whitespace-nowrap rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold leading-tight tabular-nums text-[#5B6C84]",
                            opt.badgeClassName,
                          )}
                        >
                          {opt.badge}
                        </span>
                      ) : null}
                      {isSelected && (
                        <Check className="size-3.5 text-[#9A7218]" strokeWidth={2.7} />
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

const Select = React.forwardRef(function Select(
  {
    id,
    name,
    value,
    defaultValue,
    onValueChange,
    onChange,
    options = [],
    placeholder = "Select an option",
    searchPlaceholder,
    searchable,
    error = false,
    tone = "light",
    size = "default",
    shape = "rounded",
    prefix,
    active = false,
    leftIcon: LeftIcon,
    disabled = false,
    required = false,
    align = "start",
    popoverWidth = "trigger",
    className,
    contentClassName,
    chevronClassName,
    "aria-label": ariaLabel,
  },
  ref,
) {
  const isDark = tone === "dark";

  const normalized = options.map((opt) =>
    typeof opt === "string"
      ? { value: opt, label: opt, description: null }
      : opt,
  );
  const selectedOption = normalized.find((opt) => opt.value === value) || null;

  function handleChange(nextVal) {
    onValueChange?.(nextVal);
    onChange?.({ target: { name, value: nextVal } });
  }

  // Automatically enable typing/filtering on dropdowns with 6+ options
  // (or whenever explicitly requested via `searchable={true}`).
  const useSearch =
    searchable === true ||
    (searchable !== false && normalized.length >= AUTO_SEARCH_THRESHOLD);

  if (useSearch) {
    return (
      <SearchableSelect
        forwardedRef={ref}
        id={id}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={handleChange}
        options={normalized}
        placeholder={placeholder}
        searchPlaceholder={searchPlaceholder}
        error={error}
        tone={tone}
        size={size}
        shape={shape}
        prefix={prefix}
        active={active}
        leftIcon={LeftIcon}
        disabled={disabled}
        required={required}
        align={align}
        popoverWidth={popoverWidth}
        className={className}
        contentClassName={contentClassName}
        chevronClassName={chevronClassName}
        aria-label={ariaLabel}
      />
    );
  }

  return (
    <SelectPrimitive.Root
      name={name}
      value={value}
      defaultValue={defaultValue}
      onValueChange={handleChange}
      disabled={disabled}
      required={required}
    >
      <SelectPrimitive.Trigger
        ref={ref}
        id={id}
        aria-label={ariaLabel}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={error && id ? `${id}-error` : undefined}
        className={triggerClasses({
          size,
          shape,
          isDark,
          active,
          error,
          className,
        })}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {LeftIcon && (
            <span
              className={cn(
                "shrink-0 transition-colors",
                isDark
                  ? "text-white/55 group-data-[state=open]:text-white/85"
                  : active
                    ? "text-[#0D1A3D]"
                    : "text-[#64748B] group-hover:text-[#0D1A3D] group-data-[state=open]:text-[#0D1A3D]",
              )}
            >
              {React.isValidElement(LeftIcon) ? (
                LeftIcon
              ) : (
                <LeftIcon
                  className={size === "xs" || size === "sm" ? "size-3.5" : "size-4"}
                  aria-hidden="true"
                />
              )}
            </span>
          )}
          {prefix && (
            <span
              className={cn(
                "shrink-0 font-normal",
                isDark ? "text-white/55" : "text-[#64748B]",
              )}
            >
              {prefix}
            </span>
          )}
          {selectedOption?.image && (
            <img
              src={selectedOption.image}
              alt={String(selectedOption.label || "Selected option")}
              className="size-6 shrink-0 rounded-md object-cover object-[50%_20%] ring-1 ring-black/10"
            />
          )}
          <span className="truncate font-semibold">
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
        </span>

        <SelectPrimitive.Icon asChild>
          <ChevronDown
            className={cn(
              "shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180",
              size === "xs" || size === "sm" ? "size-3.5" : "size-4",
              isDark
                ? "text-white/65"
                : active
                  ? "text-[#0D1A3D]"
                  : "text-[#64748B] group-hover:text-[#0D1A3D] group-data-[state=open]:text-[#0D1A3D]",
              chevronClassName,
            )}
            aria-hidden="true"
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className={cn(
            "select-popover z-[80] max-h-72 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white text-[#0D1A3D] shadow-[0_18px_40px_-14px_rgba(13,26,61,0.24),0_4px_12px_-4px_rgba(13,26,61,0.08)]",
            popoverWidth === "auto"
              ? "w-auto min-w-[max(var(--radix-select-trigger-width),210px)] max-w-[320px]"
              : "w-[var(--radix-select-trigger-width)] min-w-[180px]",
            contentClassName,
          )}
        >
          <SelectPrimitive.ScrollUpButton className="flex h-7 items-center justify-center bg-gradient-to-b from-white via-white to-white/70 text-[#64748B]">
            <ChevronUp className="size-4" />
          </SelectPrimitive.ScrollUpButton>

          <SelectPrimitive.Viewport className="p-1.5">
            {normalized.map((opt) => (
              <SelectPrimitive.Item
                key={opt.value}
                value={opt.value}
                disabled={opt.disabled}
                className={cn(
                  "relative flex select-none items-center justify-between gap-3 rounded-xl px-3 py-2 text-[13px] outline-none transition-colors duration-100 cursor-pointer",
                  "data-[highlighted]:bg-[#F4F7FC] data-[highlighted]:text-[#0D1A3D]",
                  "data-[state=checked]:bg-[#EEF2FA] data-[state=checked]:font-semibold data-[state=checked]:text-[#0D1A3D]",
                  "data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
                )}
              >
                <span className="flex min-w-0 flex-1 items-center gap-2.5">
                  {opt.image && (
                    <img
                      src={opt.image}
                      alt={String(opt.label || "Option preview")}
                      className="size-9 shrink-0 rounded-lg object-cover object-[50%_20%] ring-1 ring-black/8 shadow-2xs"
                    />
                  )}
                  {opt.dot && (
                    <span
                      aria-hidden="true"
                      className={cn("size-2 shrink-0 rounded-full", opt.dot)}
                    />
                  )}
                  <span className="min-w-0 flex-1">
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                    {opt.description && (
                      <span className="mt-0.5 block text-[11px] font-normal leading-snug text-[#64748B]">
                        {opt.description}
                      </span>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {opt.badge != null && (
                    <span className="rounded-full bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#5B6C84]">
                      {opt.badge}
                    </span>
                  )}
                  <SelectPrimitive.ItemIndicator className="text-[#9A7218]">
                    <Check className="size-3.5" strokeWidth={2.7} />
                  </SelectPrimitive.ItemIndicator>
                </span>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>

          <SelectPrimitive.ScrollDownButton className="flex h-7 items-center justify-center bg-gradient-to-t from-white via-white to-white/70 text-[#64748B]">
            <ChevronDown className="size-4" />
          </SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
});
Select.displayName = "Select";

export { Select };
