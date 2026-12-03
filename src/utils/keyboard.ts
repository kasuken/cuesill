export function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    target.closest("input, textarea, select, dialog[open], [contenteditable='true']") !== null
  );
}

export function toGlobalShortcut(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey || event.altKey)) {
    return null;
  }

  if (
    ["Control", "Shift", "Alt", "Meta", "Tab", "Escape", "Backspace", "Delete"].includes(
      event.key,
    )
  ) {
    return null;
  }

  const key =
    event.key === " "
      ? "Space"
      : event.key.startsWith("Arrow")
        ? event.key
        : /^[a-z0-9]$/i.test(event.key)
          ? event.key.toUpperCase()
          : null;
  if (!key) {
    return null;
  }

  const modifiers = [];
  if (event.ctrlKey || event.metaKey) {
    modifiers.push("CommandOrControl");
  }
  if (event.altKey) {
    modifiers.push("Alt");
  }
  if (event.shiftKey) {
    modifiers.push("Shift");
  }

  return [...modifiers, key].join("+");
}
